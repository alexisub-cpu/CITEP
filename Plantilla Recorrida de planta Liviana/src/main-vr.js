import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ControllersManager, XRSessionModeButton, XRTeleportMoveControl } from './vendor/threexrtoolkit.js';
import { addSceneContent, animateCharacters, animateWeldingEffect } from './scene-content.js';

const container = document.querySelector('#scene-container');
const buttonContainer = document.querySelector('#xr-button-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfd7ea);
scene.fog = new THREE.Fog(0xbfd7ea, 18, 42);

const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
camera.position.set(7, 5, 9);
const audioListener = new THREE.AudioListener();
camera.add(audioListener);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
container.appendChild(renderer.domElement);

// OrbitControls permite recorrer la versión de pantalla antes de entrar en VR.
const orbitControls = new OrbitControls(camera, renderer.domElement);
orbitControls.target.set(0, 0.8, -1);
orbitControls.enableDamping = true;
orbitControls.maxPolarAngle = Math.PI * 0.49;

const { floor, characters, weldingEffect, officeAudio } = addSceneContent(scene, audioListener);
const weldingObserverPosition = new THREE.Vector3();

// XR Components crea los controladores y resuelve teleportación, movimiento
// continuo con joystick y giro por saltos. El piso es la superficie caminable.
const controllers = new ControllersManager(renderer.xr, scene, {});
const locomotion = new XRTeleportMoveControl(renderer.xr, controllers, scene, {
	enabledHands: 'both',
	enableContinousMotion: true,
	enableControllerTeleport: true,
	restrictVerticalMovement: true,
});
locomotion.setTeleportSurfaces(floor.geometry);

const xrButton = new XRSessionModeButton(renderer, {
	mode: 'immersive-vr',
	label: 'Entrar en VR',
	activeLabel: 'Salir de VR',
	unsupportedLabel: 'VR no disponible',
	optionalFeatures: ['local-floor', 'bounded-floor'],
});
buttonContainer.appendChild(xrButton.button);
xrButton.button.addEventListener('click', () => {
	if (audioListener.context.state === 'suspended') {
		void audioListener.context.resume().catch((error) => console.warn('No se pudo activar el audio.', error));
	}
});

let previousTime = performance.now();
let elapsedTime = 0;

function resize() {
	const { clientWidth, clientHeight } = container;
	camera.aspect = clientWidth / clientHeight;
	camera.updateProjectionMatrix();
	renderer.setSize(clientWidth, clientHeight, false);
}

function animate() {
	const currentTime = performance.now();
	const deltaTime = Math.min((currentTime - previousTime) / 1000, 0.1);
	previousTime = currentTime;
	elapsedTime += deltaTime;
	animateCharacters(characters, elapsedTime);
	if (!renderer.xr.isPresenting) orbitControls.update();
	controllers.update(elapsedTime, deltaTime);
	locomotion.update(deltaTime);
	if (renderer.xr.isPresenting) {
		const xrCamera = renderer.xr.getCamera(camera);
		const userPosition = xrCamera.getWorldPosition(new THREE.Vector3());
		const row = THREE.MathUtils.clamp(Math.floor((25 - userPosition.z) / 10), 0, 4);
		const sector = userPosition.x < 0 ? row + 1 : 10 - row;
		if (sector === 1) officeAudio?.play();
		else officeAudio?.pause();
	} else {
		officeAudio?.pause();
	}
	camera.getWorldPosition(weldingObserverPosition);
	animateWeldingEffect(weldingEffect, elapsedTime, weldingObserverPosition);
	renderer.render(scene, camera);
}

window.addEventListener('resize', resize);
resize();
renderer.setAnimationLoop(animate);
