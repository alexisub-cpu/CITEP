import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { addSceneContent, animateCharacters, animateEntranceBell, animateVisitor, animateWeldingEffect, createVisitor, isInSector2Corridor, setDrillPressRunning, setVisitorIdentity } from './scene-content.js';

const container = document.querySelector('#scene-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfd7ea);
scene.fog = new THREE.Fog(0xbfd7ea, 55, 105);

const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 140);
camera.position.set(-5, 2.08, 27.8);
const audioListener = new THREE.AudioListener();
camera.add(audioListener);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(-5, 1.5, 24.8);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.minDistance = 1;
controls.maxDistance = 68;
controls.maxPolarAngle = Math.PI * 0.49;

const { floor, characters, solidColliders, officeDoor, workshopDoor, womenDoor, womenCubicleDoors, weldingEffect, entranceBellEffect, officeAudio, drillAudio } = addSceneContent(scene, audioListener);
const drillOperator = characters.find((character) => character.userData.role === 'Operario de agujereadora');
const proximityDoors = [officeDoor, workshopDoor, womenDoor, ...womenCubicleDoors];
const visitor = createVisitor(scene);
visitor.position.set(-5, 0, 27.5);
visitor.rotation.y = Math.PI;
const weldingObserverPosition = new THREE.Vector3();
const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const keys = new Set();
const moveTarget = new THREE.Vector3();
const visitorVelocity = new THREE.Vector3();
const cameraShift = new THREE.Vector3();
let movingToTarget = false;
let paused = true;
let started = false;
let drillAudioUnlocked = false;
let sceneTime = 0;
let lastSector = 1;
let clickStart = null;
let highlightedCharacter = null;
let bellResponseTimeout = null;
let bellActivationId = 0;

const ui = document.createElement('section');
ui.className = 'scene-hud';
ui.setAttribute('aria-label', 'Información y controles de la visita');
ui.innerHTML = `
	<div class="hud-title"><span class="hud-dot"></span><div><strong>Visita al galpón</strong><small id="sector-name">Sector 1 · Administración</small></div></div>
	<div class="hud-status"><span id="visit-status">Recorrido en curso</span><button id="pause-button" type="button" aria-pressed="false"><span aria-hidden="true">Ⅱ</span> Pausar <kbd>Espacio</kbd></button></div>
	<p class="hud-hint">W/S: avanzar o retroceder · A/D: girar el cuerpo · arrastrá para mirar a los lados · E: conversar</p>
	<div class="character-card" id="character-card" hidden><span class="character-role" id="character-role"></span><strong id="character-name"></strong><p id="character-dialogue"></p><div class="character-actions" id="character-actions" hidden></div><button id="close-dialogue" type="button">Cerrar</button></div>
	<section class="bell-dialogue-card" id="bell-dialogue-card" aria-labelledby="bell-dialogue-title" hidden>
		<span class="character-role">Diálogo_Timbre_1</span>
		<h2 id="bell-dialogue-title">¿Quién es?</h2>
		<div class="bell-dialogue-options" id="bell-dialogue-options"></div>
		<button class="bell-dialogue-close" id="close-bell-dialogue" type="button">Cerrar</button>
	</section>
`;
container.appendChild(ui);

const profileBadge = document.createElement('span');
profileBadge.className = 'hud-profile';
ui.querySelector('.hud-title').append(profileBadge);

const entryScreen = document.createElement('div');
entryScreen.className = 'entry-screen';
entryScreen.innerHTML = `
	<form class="entry-card" id="entry-form">
		<p class="entry-eyebrow">Recorrido interactivo · Galpón industrial</p>
		<h2>¿Desde qué lugar querés hacer el recorrido?</h2>
		<p class="entry-intro">Elegí un rol y cómo querés que se identifique tu personaje para comenzar.</p>
		<fieldset class="choice-group">
			<legend>Tu rol en la visita</legend>
			<label class="choice-card"><input type="radio" name="visitor-role" value="Jefatura de Relaciones Laborales" required><span><strong>Jefatura de Relaciones Laborales</strong><small>Recorrés la planta desde la gestión de las relaciones laborales.</small></span></label>
			<label class="choice-card"><input type="radio" name="visitor-role" value="Delegado/a del gremio"><span><strong>Delegado/a del gremio</strong><small>Visitás los puestos de trabajo y conversás con el personal.</small></span></label>
			<label class="choice-card"><input type="radio" name="visitor-role" value="Inspector/a del Ministerio de Trabajo"><span><strong>Inspector/a del Ministerio de Trabajo</strong><small>Recorrés los sectores para conocer las condiciones de trabajo.</small></span></label>
		</fieldset>
		<fieldset class="choice-group identity-group">
			<legend>Tu identidad</legend>
			<div class="identity-options">
				<label class="identity-choice"><input type="radio" name="visitor-identity" value="Hombre" required><span>Hombre</span></label>
				<label class="identity-choice"><input type="radio" name="visitor-identity" value="Mujer"><span>Mujer</span></label>
				<label class="identity-choice"><input type="radio" name="visitor-identity" value="Persona no binaria"><span>Persona no binaria</span></label>
			</div>
		</fieldset>
		<button class="entry-submit" id="entry-submit" type="submit" disabled>Continuar al recorrido <span aria-hidden="true">→</span></button>
		<p class="entry-note">Vas a poder caminar, conversar con los personajes y explorar los diez sectores.</p>
	</form>
`;
document.body.append(entryScreen);
const entryForm = entryScreen.querySelector('#entry-form');
const entrySubmit = entryScreen.querySelector('#entry-submit');

const controlsPanel = document.createElement('aside');
controlsPanel.className = 'controls-panel';
controlsPanel.hidden = true;
controlsPanel.setAttribute('aria-label', 'Ayuda para recorrer el escenario');
controlsPanel.innerHTML = `
	<div class="controls-heading"><div><p>GUÍA RÁPIDA</p><h2>Cómo recorrer</h2></div><button class="controls-close" id="controls-close" type="button" aria-label="Minimizar ayuda">×</button></div>
	<ul class="controls-list">
		<li><kbd>W / ↑</kbd><span>avanzar hacia donde mira el cuerpo</span></li>
		<li><kbd>S / ↓</kbd><span>retroceder</span></li>
		<li><kbd>A / ←</kbd><span>girar el cuerpo a la izquierda</span></li>
		<li><kbd>D / →</kbd><span>girar el cuerpo a la derecha</span></li>
		<li><kbd>Clic</kbd><span>en el piso para desplazarte</span></li>
		<li><kbd>Clic personaje</kbd><span>para acercarte y conversar</span></li>
		<li><kbd>E</kbd><span>cerca de una persona para conversar</span></li>
		<li><kbd>Espacio</kbd><span>para pausar o reanudar la escena</span></li>
		<li><kbd>Mouse</kbd><span>orbitar para mirar a los lados con la cabeza · rueda para zoom</span></li>
	</ul>
	<p class="controls-footer">Ocultá o mostrá esta ayuda con <kbd>H</kbd>.</p>
`;
document.body.append(controlsPanel);
const helpToggle = document.createElement('button');
helpToggle.className = 'controls-toggle';
helpToggle.type = 'button';
helpToggle.hidden = true;
helpToggle.innerHTML = 'Ayuda <kbd>H</kbd>';
helpToggle.setAttribute('aria-label', 'Mostrar ayuda de controles');
document.body.append(helpToggle);
const sectorName = ui.querySelector('#sector-name');
const status = ui.querySelector('#visit-status');
const pauseButton = ui.querySelector('#pause-button');
const card = ui.querySelector('#character-card');
const nameLabel = ui.querySelector('#character-name');
const roleLabel = ui.querySelector('#character-role');
const dialogue = ui.querySelector('#character-dialogue');
const closeDialogue = ui.querySelector('#close-dialogue');
const characterActions = ui.querySelector('#character-actions');
const hudHint = ui.querySelector('.hud-hint');
const defaultHudHint = hudHint.textContent;
const bellDialogueCard = ui.querySelector('#bell-dialogue-card');
const bellDialogueOptions = ui.querySelector('#bell-dialogue-options');
const closeBellDialogue = ui.querySelector('#close-bell-dialogue');
const sectorNames = ['Administración', 'Baños y vestuarios', 'Balancines', 'Perforado y soldadura', 'Producción', 'Producción', 'Preparación', 'Depósito', 'Depósito', 'Depósito'];

entryForm.addEventListener('change', () => {
	entrySubmit.disabled = !entryForm.querySelector('[name="visitor-role"]:checked') || !entryForm.querySelector('[name="visitor-identity"]:checked');
});
entryForm.addEventListener('submit', async (event) => {
	event.preventDefault();
	if (audioListener.context.state === 'suspended') {
		void audioListener.context.resume().catch((error) => console.warn('No se pudo activar el audio.', error));
	}
	const role = entryForm.querySelector('[name="visitor-role"]:checked')?.value;
	const identity = entryForm.querySelector('[name="visitor-identity"]:checked')?.value;
	if (!role || !identity) return;
	entrySubmit.disabled = true;
	const submitLabel = entrySubmit.innerHTML;
	entrySubmit.textContent = identity === 'Mujer' || identity === 'Hombre' ? 'Cargando personaje...' : 'Preparando recorrido...';
	const modelLoaded = await setVisitorIdentity(visitor, identity);
	entrySubmit.innerHTML = submitLabel;
	entrySubmit.disabled = false;
	if ((identity === 'Mujer' || identity === 'Hombre') && !modelLoaded) {
		const description = identity === 'Mujer' ? 'femenino' : 'masculino';
		entryScreen.querySelector('.entry-note').textContent = `No se pudo cargar el modelo 3D; se usara el avatar ${description} alternativo.`;
	}
	visitor.userData.profile = { role, identity };
	profileBadge.textContent = `${role} · ${identity}`;
	entryScreen.hidden = true;
	started = true;
	setPaused(false);
	controlsPanel.hidden = false;
	helpToggle.hidden = true;
	controlsPanel.querySelector('#controls-close').focus();
});

function toggleControlsHelp() {
	if (!started) return;
	controlsPanel.hidden = !controlsPanel.hidden;
	helpToggle.hidden = !controlsPanel.hidden;
	if (controlsPanel.hidden) helpToggle.focus();
	else controlsPanel.querySelector('#controls-close').focus();
}

controlsPanel.querySelector('#controls-close').addEventListener('click', toggleControlsHelp);
helpToggle.addEventListener('click', toggleControlsHelp);

function getSector(position) {
	const row = THREE.MathUtils.clamp(Math.floor((25 - position.z) / 10), 0, 4);
	return position.x < 0 ? row + 1 : 10 - row;
}

function updateSector() {
	const current = getSector(visitor.position);
	sectorName.textContent = `Sector ${current} · ${sectorNames[current - 1]}`;
	if (current === 1 && started && !paused) officeAudio?.play();
	else officeAudio?.pause();
	if (current !== lastSector) {
		status.textContent = `Entraste al sector ${current}`;
		status.classList.add('status-pulse');
		window.setTimeout(() => status.classList.remove('status-pulse'), 1200);
		lastSector = current;
	}
}

function setPaused(nextState) {
	paused = nextState;
	movingToTarget = false;
	visitorVelocity.set(0, 0, 0);
	keys.clear();
	pauseButton.setAttribute('aria-pressed', String(paused));
	pauseButton.innerHTML = paused ? '<span aria-hidden="true">▶</span> Reanudar <kbd>Espacio</kbd>' : '<span aria-hidden="true">Ⅱ</span> Pausar <kbd>Espacio</kbd>';
	status.textContent = paused ? 'Escena en pausa' : 'Recorrido en curso';
	ui.classList.toggle('is-paused', paused);
	if (paused) {
		officeAudio?.pause();
		drillAudio?.pause();
	} else if (started) {
		if (getSector(visitor.position) === 1) officeAudio?.play();
		if (drillAudioUnlocked && drillOperator?.userData.drillRunning !== false) drillAudio?.play();
	}
}

function showCharacter(character, response = null) {
	roleLabel.textContent = character.userData.role;
	nameLabel.textContent = character.userData.name;
	dialogue.textContent = response ?? character.userData.dialogue;
	characterActions.replaceChildren();
	characterActions.hidden = true;
	if (character === drillOperator) {
		const running = character.userData.drillRunning !== false;
		const action = document.createElement('button');
		action.type = 'button';
		action.className = running ? 'drill-pause-action' : 'drill-resume-action';
		action.textContent = running ? '¿Podés detener la tarea un momento?' : '¿Podés reanudar el trabajo?';
		action.addEventListener('click', () => {
			setDrillPressRunning(character, !running, sceneTime);
			if (running) {
				drillAudio?.pause();
				showCharacter(character, 'Claro, ya detuve la agujereadora. Avisame cuando quieras que la ponga en marcha de nuevo.');
			} else {
				if (drillAudioUnlocked) drillAudio?.play();
				showCharacter(character, 'Listo, reanudé el trabajo.');
			}
		});
		characterActions.append(action);
		characterActions.hidden = false;
	}
	card.hidden = false;
	status.textContent = `Conversando con ${character.userData.name}`;
}

function closeCharacter() {
	card.hidden = true;
	characterActions.hidden = true;
	status.textContent = paused ? 'Escena en pausa' : 'Recorrido en curso';
}

function nearestCharacter(maxDistance = 3.3) {
	let found = null;
	let nearest = maxDistance;
	for (const character of characters) {
		if (!character.visible) continue;
		const distance = visitor.position.distanceTo(character.position);
		if (distance < nearest) { nearest = distance; found = character; }
	}
	return found;
}

function rotateFollowCameraWithVisitor(turn) {
	if (Math.abs(turn) <= 0.0001) return;
	const yaw = new THREE.Vector3(0, 1, 0);
	const cameraOffset = camera.position.clone().sub(visitor.position).applyAxisAngle(yaw, turn);
	const targetOffset = controls.target.clone().sub(visitor.position).applyAxisAngle(yaw, turn);
	camera.position.copy(visitor.position).add(cameraOffset);
	controls.target.copy(visitor.position).add(targetOffset);
}

function updateProximityDoor(door, delta) {
	const distance = Math.hypot(visitor.position.x - door.x, visitor.position.z - door.z);
	if (door.openSide === 0 && distance < (door.openDistance ?? 3.2)) {
		door.openSide = visitor.position[door.axis] >= door[door.axis] ? 1 : -1;
	}
	const shouldOpen = door.openSide !== 0 && distance < (door.closeDistance ?? 4.1);
	const targetAngle = shouldOpen ? (door.openSide > 0 ? door.positiveOpenAngle : door.negativeOpenAngle) : 0;
	const easing = 1 - Math.exp(-9 * delta);
	door.hinge.rotation.y += (targetAngle - door.hinge.rotation.y) * easing;
	if (Math.abs(targetAngle - door.hinge.rotation.y) < 0.002) door.hinge.rotation.y = targetAngle;
	if (targetAngle === 0 && Math.abs(door.hinge.rotation.y) < 0.03) door.openSide = 0;
	door.hinge.updateMatrixWorld(true);
}

function moveVisitor(x, z, delta, faceMovement = true) {
	const oldPosition = visitor.position.clone();
	const oldRotation = visitor.rotation.y;
	const collidesWithSolid = (candidateX, candidateZ) => solidColliders.some((solid) => {
		const bounds = solid.object ? new THREE.Box3().setFromObject(solid.object) : solid;
		const closestX = THREE.MathUtils.clamp(candidateX, bounds.minX, bounds.maxX);
		const closestZ = THREE.MathUtils.clamp(candidateZ, bounds.minZ, bounds.maxZ);
		return (candidateX - closestX) ** 2 + (candidateZ - closestZ) ** 2 < 0.38 ** 2;
	});
	const nextX = THREE.MathUtils.clamp(x, -9.25, 9.25);
	const nextZ = THREE.MathUtils.clamp(z, -24.5, 28.5);
	visitor.position.x = collidesWithSolid(nextX, oldPosition.z) ? oldPosition.x : nextX;
	visitor.position.z = collidesWithSolid(visitor.position.x, nextZ) ? oldPosition.z : nextZ;
	if (visitor.position.distanceToSquared(oldPosition) > 0) {
		const shift = new THREE.Vector3().subVectors(visitor.position, oldPosition);
		controls.target.add(shift);
		camera.position.add(shift);
		if (faceMovement) {
			const desiredRotation = Math.atan2(shift.x, shift.z);
			const angleDifference = Math.atan2(Math.sin(desiredRotation - oldRotation), Math.cos(desiredRotation - oldRotation));
			visitor.rotation.y = oldRotation + angleDifference * (1 - Math.exp(-10 * delta));
			const turn = THREE.MathUtils.euclideanModulo(visitor.rotation.y - oldRotation + Math.PI, Math.PI * 2) - Math.PI;
			rotateFollowCameraWithVisitor(turn);
		}
		updateSector();
	}
}

function walkTo(x, z) {
	moveTarget.set(THREE.MathUtils.clamp(x, -9.1, 9.1), 0, THREE.MathUtils.clamp(z, -24.1, 28));
	movingToTarget = visitor.position.distanceTo(moveTarget) > 0.15;
}

function updateMovement(delta) {
	const direction = new THREE.Vector3();
	const turnDirection = (keys.has('a') || keys.has('arrowleft') ? 1 : 0) - (keys.has('d') || keys.has('arrowright') ? 1 : 0);
	if (turnDirection !== 0) {
		movingToTarget = false;
		const turn = turnDirection * 1.8 * delta;
		visitor.rotation.y += turn;
		rotateFollowCameraWithVisitor(turn);
	}
	const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), visitor.rotation.y);
	if (keys.has('w') || keys.has('arrowup')) direction.add(forward);
	if (keys.has('s') || keys.has('arrowdown')) direction.sub(forward);
	let targetSpeed = 0;
	let faceMovement = false;
	if (direction.lengthSq() > 0) {
		movingToTarget = false;
		direction.normalize();
		targetSpeed = 5.3;
	} else if (movingToTarget) {
		const offset = new THREE.Vector3().subVectors(moveTarget, visitor.position);
		const distance = offset.length();
		if (distance < 0.12) movingToTarget = false;
		else {
			direction.copy(offset).normalize();
			targetSpeed = Math.min(4.4, distance * 2.6);
			faceMovement = true;
		}
	}
	const response = 1 - Math.exp(-(targetSpeed > 0 ? 7.5 : 6.5) * delta);
	visitorVelocity.x += (direction.x * targetSpeed - visitorVelocity.x) * response;
	visitorVelocity.z += (direction.z * targetSpeed - visitorVelocity.z) * response;
	if (Math.abs(visitorVelocity.x) < 0.015) visitorVelocity.x = 0;
	if (Math.abs(visitorVelocity.z) < 0.015) visitorVelocity.z = 0;
	const oldPosition = visitor.position.clone();
	moveVisitor(visitor.position.x + visitorVelocity.x * delta, visitor.position.z + visitorVelocity.z * delta, delta, faceMovement);
	const actualMove = visitor.position.clone().sub(oldPosition);
	if (Math.abs(actualMove.x) < Math.abs(visitorVelocity.x * delta) * 0.5) visitorVelocity.x = 0;
	if (Math.abs(actualMove.z) < Math.abs(visitorVelocity.z * delta) * 0.5) visitorVelocity.z = 0;
}

function findCharacterFromClick(event) {
	const bounds = renderer.domElement.getBoundingClientRect();
	pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
	raycaster.setFromCamera(pointer, camera);
	const hits = raycaster.intersectObjects(characters, true);
	for (const hit of hits) {
		const character = hit.object.userData.character;
		if (character) return character;
	}
	return null;
}

function findEntranceBellFromClick(event) {
	if (!entranceBellEffect.model) return false;
	const bounds = renderer.domElement.getBoundingClientRect();
	pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
	raycaster.setFromCamera(pointer, camera);
	return raycaster.intersectObject(entranceBellEffect.model, true).length > 0;
}

function getEntranceBellResponses(identity) {
	if (identity === 'Mujer') {
		return [
			'Soy la nueva delegada del gremio',
			'Soy la nueva responsable de Relaciones Laborales',
			'Soy Inspectora del Ministerio de Trabajo.',
			'Soy la novia de gasparín',
		];
	}
	if (identity === 'Hombre') {
		return [
			'Soy el nuevo delegado del gremio',
			'Soy el nuevo responsable de Relaciones Laborales',
			'Soy Inspector del Ministerio de Trabajo.',
			'Soy el fantasma de la Navidad',
		];
	}
	return [
		'Soy la nueva persona delegada del gremio',
		'Soy la nueva persona responsable de Relaciones Laborales',
		'Soy quien inspecciona para el Ministerio de Trabajo.',
		'Soy un espíritu de la Navidad',
	];
}

function showEntranceBellDialogue() {
	const identity = visitor.userData.profile?.identity;
	if (!identity) {
		console.error('No se puede mostrar Diálogo_Timbre_1 sin conocer la identidad elegida.');
		return;
	}
	bellDialogueOptions.replaceChildren();
	getEntranceBellResponses(identity).forEach((response, index) => {
		const option = document.createElement('button');
		option.className = 'bell-dialogue-option';
		option.type = 'button';
		const marker = document.createElement('strong');
		marker.textContent = `M${index + 1}`;
		const label = document.createElement('span');
		label.textContent = response;
		option.append(marker, label);
		option.addEventListener('click', () => {
			bellDialogueCard.hidden = true;
			status.textContent = `Respondiste: «${response}»`;
		});
		bellDialogueOptions.append(option);
	});
	card.hidden = true;
	bellDialogueCard.hidden = false;
	status.textContent = 'Elegí qué responder al timbre';
	bellDialogueOptions.querySelector('button')?.focus();
}

function activateEntranceBell() {
	const activationId = ++bellActivationId;
	if (bellResponseTimeout !== null) window.clearTimeout(bellResponseTimeout);
	bellDialogueCard.hidden = true;
	bellResponseTimeout = window.setTimeout(() => {
		bellResponseTimeout = null;
		if (activationId === bellActivationId) showEntranceBellDialogue();
	}, 3000);
}

function findFloorPoint(event) {
	const bounds = renderer.domElement.getBoundingClientRect();
	pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
	raycaster.setFromCamera(pointer, camera);
	return raycaster.intersectObject(floor, false)[0]?.point ?? null;
}

function onSceneClick(event) {
	if (event.button !== 0 || !started || paused || !clickStart || Math.hypot(event.clientX - clickStart.x, event.clientY - clickStart.y) > 7) return;
	if (findEntranceBellFromClick(event)) {
		activateEntranceBell();
		return;
	}
	const character = findCharacterFromClick(event);
	if (character) {
		const distance = visitor.position.distanceTo(character.position);
		if (distance <= 3.6) showCharacter(character);
		else walkTo(character.position.x, character.position.z + 1.4);
		return;
	}
	const point = findFloorPoint(event);
	if (point) walkTo(point.x, point.z);
}

function onKeyDown(event) {
	const key = event.key.toLowerCase();
	if (key === 'h') {
		event.preventDefault();
		toggleControlsHelp();
		return;
	}
	if (key === ' ' || key === 'spacebar') {
		if (!started) return;
		event.preventDefault();
		if (!event.repeat) setPaused(!paused);
		return;
	}
	if (['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright'].includes(key)) {
		event.preventDefault();
		if (started && !paused) keys.add(key);
	}
	if (key === 'e' && started && !paused) {
		const character = nearestCharacter();
		if (character) showCharacter(character);
	}
	if (key === 'escape') closeCharacter();
}

function resize() {
	const { clientWidth, clientHeight } = container;
	camera.aspect = clientWidth / clientHeight;
	camera.updateProjectionMatrix();
	renderer.setSize(clientWidth, clientHeight, false);
}

function updateVisitorHead(delta) {
	const head = visitor.userData.bodyParts?.head;
	if (!head) return;
	const viewDirection = new THREE.Vector3();
	camera.getWorldDirection(viewDirection);
	viewDirection.y = 0;
	if (viewDirection.lengthSq() < 0.000001) return;
	viewDirection.normalize();
	const viewYaw = Math.atan2(viewDirection.x, viewDirection.z);
	const relativeYaw = Math.atan2(Math.sin(viewYaw - visitor.rotation.y), Math.cos(viewYaw - visitor.rotation.y));
	const targetYaw = THREE.MathUtils.clamp(relativeYaw, -1.25, 1.25);
	const difference = Math.atan2(Math.sin(targetYaw - head.rotation.y), Math.cos(targetYaw - head.rotation.y));
	head.rotation.y += difference * (1 - Math.exp(-8 * delta));
}

renderer.domElement.addEventListener('pointerdown', (event) => { clickStart = { x: event.clientX, y: event.clientY }; });
renderer.domElement.addEventListener('pointerup', onSceneClick);
window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());
window.addEventListener('resize', resize);
pauseButton.addEventListener('click', () => setPaused(!paused));
closeDialogue.addEventListener('click', closeCharacter);
closeBellDialogue.addEventListener('click', () => {
	bellDialogueCard.hidden = true;
	status.textContent = paused ? 'Escena en pausa' : 'Recorrido en curso';
});
resize();

function animate() {
	const delta = Math.min(clock.getDelta(), 0.05);
	if (started && !paused) {
		sceneTime += delta;
		for (const door of proximityDoors) updateProximityDoor(door, delta);
		const previousPosition = visitor.position.clone();
		updateMovement(delta);
		if (!drillAudioUnlocked && drillOperator?.userData.drillRunning !== false && isInSector2Corridor(visitor.position)) {
			drillAudioUnlocked = true;
			drillAudio?.play();
		}
		const walking = visitor.position.distanceToSquared(previousPosition) > 0.000001;
		animateVisitor(visitor, sceneTime, walking, delta);
		animateCharacters(characters, sceneTime);
		camera.getWorldPosition(weldingObserverPosition);
		animateWeldingEffect(weldingEffect, sceneTime, weldingObserverPosition);
		animateEntranceBell(entranceBellEffect, visitor.position, sceneTime);
		const nearby = nearestCharacter(5.5);
		if (nearby === drillOperator) {
			hudHint.textContent = drillOperator.userData.drillRunning === false
				? 'E: hablar con el operario y pedirle que reanude el trabajo'
				: 'E: hablar con el operario y pedirle una pausa';
		} else {
			hudHint.textContent = defaultHudHint;
		}
		if (nearby !== highlightedCharacter) {
			highlightedCharacter = nearby;
			container.classList.toggle('can-interact', Boolean(nearby));
		}
	}
	controls.update();
	if (started && !paused) updateVisitorHead(delta);
	renderer.render(scene, camera);
}

renderer.setAnimationLoop(animate);
