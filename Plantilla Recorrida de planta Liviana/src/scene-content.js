import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import officeSoundUrl from '../assets/audio/Oficina1.mp3?url';
import drillSoundUrl from '../assets/audio/Taladro_el\u00e9ctrico.mp3?url';

let femaleVisitorAssetPromise;
let maleVisitorAssetPromise;
let electricalPanelAssetPromise;
let toiletAssetPromise;
let receptionSofaAssetPromise;
let officeChairAssetPromise;
let officeMonitorAssetPromise;
let officeLDeskAssetPromise;
let officeDeskAssetPromise;
let entranceBellAssetPromise;
let redBasketAssetPromise;
let officeKeyboardAssetPromise;
const STANDARD_CHARACTER_HEIGHT = 1.78;
const PROCEDURAL_CHARACTER_SCALE = STANDARD_CHARACTER_HEIGHT / 2.1;

function loadOfficeKeyboardAsset() {
	if (!officeKeyboardAssetPromise) {
		const modelUrl = `${import.meta.env.BASE_URL}models/Teclado.glb`;
		officeKeyboardAssetPromise = new GLTFLoader().loadAsync(modelUrl);
	}
	return officeKeyboardAssetPromise;
}

function loadRedBasketAsset() {
	if (!redBasketAssetPromise) {
		const modelUrl = `${import.meta.env.BASE_URL}models/Canasto_plástico_rojo.glb`;
		redBasketAssetPromise = new GLTFLoader().loadAsync(modelUrl);
	}
	return redBasketAssetPromise;
}

function loadToiletAsset() {
	if (!toiletAssetPromise) {
		// Asset credit: "Wc mid level cistern with no seat" by Yaiyeondurising, CC BY-SA 4.0.
		// Source: https://sketchfab.com/3d-models/wc-mid-level-cistern-with-no-seat-4ae09af3d1204221b3a40eef05732ece
		const modelUrl = `${import.meta.env.BASE_URL}models/Inodoro_con_descarga.glb`;
		toiletAssetPromise = new GLTFLoader().loadAsync(modelUrl);
	}
	return toiletAssetPromise;
}

function loadOfficeChairAsset() {
	if (!officeChairAssetPromise) {
		// Asset credit: "Office Chair" by jkvarel, CC BY 4.0.
		// Source: https://sketchfab.com/3d-models/office-chair-59c1fd83b17842bbb7000a1267da4f23
		const modelUrl = `${import.meta.env.BASE_URL}models/Silla_Oficina_1.glb`;
		officeChairAssetPromise = new GLTFLoader().loadAsync(modelUrl);
	}
	return officeChairAssetPromise;
}

function addEntranceBell(scene) {
	const position = new THREE.Vector3(-7.05, 1.45, 25.19);
	const rings = [0, 0.5].map((phase) => {
		const ring = new THREE.Mesh(
			new THREE.TorusGeometry(0.19, 0.018, 8, 48),
			new THREE.MeshBasicMaterial({
				color: 0xffd274,
				transparent: true,
				opacity: 0,
				side: THREE.DoubleSide,
				depthWrite: false,
				blending: THREE.AdditiveBlending,
				toneMapped: false,
			}),
		);
		ring.position.copy(position).add(new THREE.Vector3(0, 0, 0.12 + phase * 0.002));
		ring.visible = false;
		ring.userData.phase = phase;
		scene.add(ring);
		return ring;
	});
	const glow = new THREE.PointLight(0xffc45e, 0, 1.6, 2);
	glow.position.copy(position).z += 0.14;
	scene.add(glow);
	const effect = { position, rings, glow, model: null };

	if (!entranceBellAssetPromise) {
		const modelUrl = `${import.meta.env.BASE_URL}models/Timbre.glb`;
		entranceBellAssetPromise = new GLTFLoader().loadAsync(modelUrl);
	}
	entranceBellAssetPromise.then(({ scene: asset }) => {
		const model = asset.clone(true);
		model.updateMatrixWorld(true);
		let bounds = new THREE.Box3().setFromObject(model);
		const dimensions = bounds.getSize(new THREE.Vector3());
		if (dimensions.x <= 0 || dimensions.y <= 0 || dimensions.z <= 0) throw new Error('El modelo no tiene dimensiones válidas.');
		model.scale.setScalar(0.18 / dimensions.y);
		model.updateMatrixWorld(true);
		bounds = new THREE.Box3().setFromObject(model);
		const center = bounds.getCenter(new THREE.Vector3());
		model.position.set(-7.05 - center.x, 1.45 - center.y, 25.19 - center.z);
		model.traverse((part) => {
			if (part.isMesh) {
				part.castShadow = true;
				part.receiveShadow = true;
			}
		});
		model.name = 'main-entrance-bell';
		model.traverse((part) => {
			if (part.isMesh) part.userData.entranceBell = true;
		});
		effect.model = model;
		scene.add(model);
	}).catch((error) => {
		console.error('No se pudo cargar public/models/Timbre.glb.', error);
	});
	return effect;
}

export function animateEntranceBell(effect, visitorPosition, time) {
	if (!effect || !visitorPosition) return;
	const distance = Math.hypot(visitorPosition.x - effect.position.x, visitorPosition.z - effect.position.z);
	const proximity = 1 - THREE.MathUtils.smoothstep(distance, 1.4, 2.2);
	for (const ring of effect.rings) {
		if (proximity <= 0) {
			ring.visible = false;
			continue;
		}
		const phase = (time * 0.8 + ring.userData.phase) % 1;
		ring.visible = true;
		ring.scale.setScalar(0.8 + phase * 1.2);
		ring.material.opacity = proximity * (1 - phase) * 0.85;
	}
	effect.glow.intensity = proximity * (0.35 + Math.sin(time * 4) * 0.2);
}

function addOfficeMonitor(parent, deskHeight = 0.88, deskDepth = 0.9) {
	const monitorZ = -deskDepth / 2 + 0.15;
	const monitor = new THREE.Group();
	const blocker = new THREE.Mesh(
		new THREE.BoxGeometry(0.72, 0.55, 0.24),
		new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
	);
	blocker.position.set(0, deskHeight + 0.305, monitorZ);
	blocker.visible = false;
	blocker.userData.solid = true;
	monitor.add(blocker);
	parent.add(monitor);

	if (!officeMonitorAssetPromise) {
		// Asset credit: "Computer" by Amy, CC BY 4.0.
		// Source: https://sketchfab.com/3d-models/computer-d6332219454e45f3b27d834224238f28
		const modelUrl = `${import.meta.env.BASE_URL}models/Monitor.glb`;
		officeMonitorAssetPromise = new GLTFLoader().loadAsync(modelUrl);
	}
	officeMonitorAssetPromise.then(({ scene: asset }) => {
		const model = asset.clone(true);
		model.updateMatrixWorld(true);
		let bounds = new THREE.Box3().setFromObject(model);
		const dimensions = bounds.getSize(new THREE.Vector3());
		if (dimensions.x <= 0 || dimensions.y <= 0) throw new Error('El modelo no tiene dimensiones válidas.');
		model.scale.setScalar(0.62 / dimensions.x);
		model.updateMatrixWorld(true);
		bounds = new THREE.Box3().setFromObject(model);
		const center = bounds.getCenter(new THREE.Vector3());
		model.position.set(-center.x, deskHeight + 0.005 - bounds.min.y, monitorZ - center.z);
		model.traverse((part) => {
			if (part.isMesh) {
				part.castShadow = true;
				part.receiveShadow = true;
			}
		});
		model.name = 'office-monitor-model';
		monitor.add(model);
	}).catch((error) => {
		monitor.remove(blocker);
		blocker.geometry.dispose();
		blocker.material.dispose();
		console.error('No se pudo cargar Monitor.glb.', error);
	});
}

function addOfficeKeyboard(parent, deskHeight) {
	const keyboardZ = 0.11;
	loadOfficeKeyboardAsset().then(({ scene: asset }) => {
		const model = asset.clone(true);
		model.updateMatrixWorld(true);
		let bounds = new THREE.Box3().setFromObject(model);
		const dimensions = bounds.getSize(new THREE.Vector3());
		if (dimensions.x <= 0 || dimensions.y <= 0 || dimensions.z <= 0) {
			throw new Error('El modelo de teclado no tiene dimensiones válidas.');
		}
		model.scale.setScalar(0.42 / dimensions.x);
		model.updateMatrixWorld(true);
		bounds = new THREE.Box3().setFromObject(model);
		const center = bounds.getCenter(new THREE.Vector3());
		model.position.set(-center.x, deskHeight - bounds.min.y, keyboardZ - center.z);
		model.traverse((part) => {
			if (part.isMesh) {
				part.castShadow = true;
				part.receiveShadow = true;
			}
		});
		model.name = 'office-keyboard-model';
		parent.add(model);
	}).catch((error) => {
		console.error('No se pudo cargar Teclado.glb.', error);
	});
}

function addToilet(scene, x, z) {
	const blocker = new THREE.Mesh(
		new THREE.BoxGeometry(0.85, 1.9, 0.72),
		new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
	);
	blocker.position.set(x, 0.95, z);
	blocker.visible = false;
	blocker.userData.solid = true;
	scene.add(blocker);

	loadToiletAsset().then(({ scene: asset }) => {
		const model = asset.clone(true);
		// The GLB already converts its Z-up source to Y-up; turn the bowl toward the door.
		model.rotation.y = Math.PI / 2;
		model.updateMatrixWorld(true);
		let bounds = new THREE.Box3().setFromObject(model);
		const dimensions = bounds.getSize(new THREE.Vector3());
		if (dimensions.y <= 0) throw new Error('El modelo no tiene una altura válida.');
		model.scale.setScalar(1.9 / dimensions.y);
		model.updateMatrixWorld(true);
		bounds = new THREE.Box3().setFromObject(model);
		const center = bounds.getCenter(new THREE.Vector3());
		model.position.set(x - center.x, -bounds.min.y, z - center.z);
		model.traverse((part) => {
			if (part.isMesh) {
				part.castShadow = true;
				part.receiveShadow = true;
			}
		});
		model.name = `women-cubicle-toilet-${z}`;
		scene.add(model);
	}).catch((error) => {
		scene.remove(blocker);
		blocker.geometry.dispose();
		blocker.material.dispose();
		console.error('No se pudo cargar Inodoro_con_descarga.glb.', error);
	});
}

function addReceptionSofa(scene, x, z) {
	// Asset credit: "Modern Leather Sofa 3D Model | Furniture | Couch" by INDOITER, CC BY 4.0.
	// Source: https://sketchfab.com/3d-models/modern-leather-sofa-3d-model-furniture-couch-86b80150953544e98dbd99a40d1156ec
	const blocker = new THREE.Mesh(
		new THREE.BoxGeometry(1.05, 1.0, 2.2),
		new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
	);
	blocker.position.set(x, 0.5, z);
	blocker.visible = false;
	blocker.userData.solid = true;
	scene.add(blocker);

	if (!receptionSofaAssetPromise) {
		const modelUrl = `${import.meta.env.BASE_URL}models/Sofa_de_tres_cuerpos.glb`;
		receptionSofaAssetPromise = new GLTFLoader().loadAsync(modelUrl);
	}
	receptionSofaAssetPromise.then(({ scene: asset }) => {
		const model = asset.clone(true);
		model.updateMatrixWorld(true);
		let bounds = new THREE.Box3().setFromObject(model);
		let dimensions = bounds.getSize(new THREE.Vector3());
		// Align the sofa's longest axis along the reception wall, facing the room.
		model.rotation.y = dimensions.x > dimensions.z ? Math.PI / 2 : 0;
		model.updateMatrixWorld(true);
		bounds = new THREE.Box3().setFromObject(model);
		dimensions = bounds.getSize(new THREE.Vector3());
		const horizontalLength = Math.max(dimensions.x, dimensions.z);
		if (horizontalLength <= 0 || dimensions.y <= 0) throw new Error('El modelo no tiene dimensiones válidas.');
		model.scale.setScalar(2.15 / horizontalLength);
		model.updateMatrixWorld(true);
		bounds = new THREE.Box3().setFromObject(model);
		const center = bounds.getCenter(new THREE.Vector3());
		model.position.set(x - center.x, -bounds.min.y, z - center.z);
		model.traverse((part) => {
			if (part.isMesh) {
				part.castShadow = true;
				part.receiveShadow = true;
			}
		});
		model.name = 'reception-three-seat-sofa';
		scene.add(model);
	}).catch((error) => {
		scene.remove(blocker);
		blocker.geometry.dispose();
		blocker.material.dispose();
		console.error('No se pudo cargar Sofa_de_tres_cuerpos.glb.', error);
	});
}

function loadFemaleVisitorAsset() {
	if (!femaleVisitorAssetPromise) {
		const loader = new GLTFLoader();
		const modelUrl = `${import.meta.env.BASE_URL}models/Mujer_1.glb`;
		femaleVisitorAssetPromise = loader.loadAsync(modelUrl);
	}
	return femaleVisitorAssetPromise;
}

function loadMaleVisitorAsset() {
	if (!maleVisitorAssetPromise) {
		const loader = new GLTFLoader();
		const modelUrl = `${import.meta.env.BASE_URL}models/Hombre_1.glb`;
		maleVisitorAssetPromise = loader.loadAsync(modelUrl);
	}
	return maleVisitorAssetPromise;
}

// Asset credit: "AC" by giga (Sketchfab), CC BY 4.0.
// Source: https://sketchfab.com/3d-models/ac-5394c50890d94351abf4468e979f11b0
async function addOfficeAirConditioner(scene) {
	const modelUrl = `${import.meta.env.BASE_URL}models/Aire_acondicionado.glb`;
	try {
		const { scene: model } = await new GLTFLoader().loadAsync(modelUrl);
		model.name = 'office-wall-air-conditioner';
		model.rotation.y = Math.PI / 2;
		// Match a compact indoor unit: 1.2 m wide, 0.5 m tall, and 0.32 m deep.
		model.scale.set(0.6, 0.75, 0.16);
		model.updateMatrixWorld(true);
		const bounds = new THREE.Box3().setFromObject(model);
		const center = bounds.getCenter(new THREE.Vector3());
		model.position.set(-9.5 - center.x, 2.5 - center.y, 22.2 - center.z);
		model.traverse((part) => {
			if (part.isMesh) {
				part.castShadow = true;
				part.receiveShadow = true;
			}
		});
		scene.add(model);
	} catch (error) {
		console.error('No se pudo cargar public/models/Aire_acondicionado.glb.', error);
	}
}

async function addOfficeElectricalPanel(scene) {
	if (!electricalPanelAssetPromise) {
		const modelUrl = `${import.meta.env.BASE_URL}models/Tablero el\u00e9ctrico.glb`;
		electricalPanelAssetPromise = new GLTFLoader().loadAsync(modelUrl);
	}
	try {
		const { scene: model } = await electricalPanelAssetPromise;
		model.name = 'sector-1-electrical-panel';
		model.rotation.y = Math.PI / 2;
		model.updateMatrixWorld(true);
		const bounds = new THREE.Box3().setFromObject(model);
		const center = bounds.getCenter(new THREE.Vector3());
		// Keep the rear edge just outside the inner face of the left wall (x = -9.66).
		model.position.set(-9.655 - bounds.min.x, 1.6 - center.y, 18 - center.z);
		model.traverse((part) => {
			if (part.isMesh) {
				part.castShadow = true;
				part.receiveShadow = true;
			}
		});
		scene.add(model);
	} catch (error) {
		console.error('No se pudo cargar el tablero eléctrico del Sector 1.', error);
	}
}

function addManualPalletTruck(scene, x, z) {
	// Asset credit: "Pallet truck" by Jinhong Jeong, CC BY-NC 4.0.
	// Source: https://sketchfab.com/3d-models/pallet-truck-34929e80fca74e92b84434b5a6e291d7
	const blocker = new THREE.Mesh(
		new THREE.BoxGeometry(1.4, 1.25, 0.62),
		new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
	);
	blocker.position.set(x, 0.625, z);
	blocker.visible = false;
	blocker.userData.solid = true;
	scene.add(blocker);

	const modelUrl = `${import.meta.env.BASE_URL}models/Zorra_manual.glb`;
	new GLTFLoader().load(modelUrl, (gltf) => {
		const model = gltf.scene;
		// The source model is Z-up; rotate it into the scene's Y-up coordinates,
		// then orient its long axis along the aisle.
		model.rotation.set(-Math.PI / 2, Math.PI / 2, 0);
		model.updateMatrixWorld(true);
		let bounds = new THREE.Box3().setFromObject(model);
		const dimensions = bounds.getSize(new THREE.Vector3());
		const horizontalLength = Math.max(dimensions.x, dimensions.z);
		if (horizontalLength <= 0 || dimensions.y <= 0) {
			console.error('Zorra_manual.glb no tiene dimensiones válidas.');
			return;
		}
		model.scale.setScalar(1.4 / horizontalLength);
		model.updateMatrixWorld(true);
		bounds = new THREE.Box3().setFromObject(model);
		const center = bounds.getCenter(new THREE.Vector3());
		model.position.set(x - center.x, -bounds.min.y, z - center.z);
		model.traverse((part) => {
			if (part.isMesh) {
				part.castShadow = true;
				part.receiveShadow = true;
			}
		});
		model.name = 'manual-pallet-truck-sector-9';
		scene.add(model);
	}, undefined, (error) => console.error('No se pudo cargar Zorra_manual.glb.', error));
}

export function isInSector2Corridor(position) {
	return Math.abs(position.x + 5) <= 0.825 && position.z > 5.3 && position.z < 14.9;
}

const material = (color, roughness = 0.82, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

function box(parent, size, position, color, options = {}) {
	const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material(color, options.roughness, options.metalness));
	mesh.position.set(...position);
	mesh.castShadow = options.castShadow ?? true;
	mesh.receiveShadow = true;
	if (options.solid) mesh.userData.solid = true;
	parent.add(mesh);
	return mesh;
}

function beam(parent, start, end, thickness, color, radialSegments = 6) {
	const a = new THREE.Vector3(...start);
	const b = new THREE.Vector3(...end);
	const direction = new THREE.Vector3().subVectors(b, a);
	const mesh = new THREE.Mesh(new THREE.CylinderGeometry(thickness, thickness, direction.length(), radialSegments), material(color, 0.48, 0.72));
	mesh.position.copy(a).add(b).multiplyScalar(0.5);
	mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
	mesh.castShadow = true;
	parent.add(mesh);
	return mesh;
}

function textPanel(parent, text, position, width = 2.1, height = 0.65) {
	const canvas = document.createElement('canvas');
	canvas.width = 512;
	canvas.height = 160;
	const context = canvas.getContext('2d');
	context.fillStyle = '#17313d';
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.strokeStyle = '#e4b967';
	context.lineWidth = 8;
	context.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
	context.fillStyle = '#fff8e8';
	context.font = 'bold 48px sans-serif';
	context.textAlign = 'center';
	context.textBaseline = 'middle';
	context.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width - 36);
	const texture = new THREE.CanvasTexture(canvas);
	const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.74, side: THREE.DoubleSide }));
	mesh.position.set(...position);
	parent.add(mesh);
	return mesh;
}

function addPress(parent, x, z, index) {
	const dark = 0x273941;
	const safety = 0xe6a52f;
	box(parent, [2.1, 0.22, 1.6], [x, 0.13, z], dark, { metalness: 0.35, solid: true });
	for (const side of [-0.82, 0.82]) {
		box(parent, [0.22, 2.25, 0.24], [x + side, 1.25, z], safety, { metalness: 0.26, solid: true });
		box(parent, [0.48, 0.2, 0.28], [x + side, 2.35, z], dark, { metalness: 0.38, solid: true });
	}
	box(parent, [1.85, 0.18, 0.5], [x, 1.13, z], 0x85969a, { metalness: 0.62, solid: true });
	box(parent, [0.54, 0.84, 0.55], [x, 1.78, z], 0x53686c, { metalness: 0.5, solid: true });
	box(parent, [2.55, 0.08, 1.94], [x, 0.03, z], index % 2 ? 0x35464b : 0x485a5d, { castShadow: false, solid: true });
}

function addDrill(parent, x, z, index) {
	const yellow = index % 2 ? 0xe6a52f : 0xd88c32;
	box(parent, [0.95, 0.22, 0.95], [x, 0.14, z], 0x25333a, { metalness: 0.34, solid: true });
	box(parent, [0.68, 1.35, 0.58], [x, 0.9, z], yellow, { metalness: 0.22, solid: true });
	box(parent, [0.28, 0.82, 0.3], [x + 0.12, 1.8, z], 0x60747a, { metalness: 0.63, solid: true });
	box(parent, [0.92, 0.18, 0.72], [x, 1.5, z], 0x42565b, { metalness: 0.48, solid: true });
	const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.48, 8), material(0xbac2c2, 0.35, 0.85));
	bit.position.set(x + 0.12, 1.1, z);
	bit.userData.solid = true;
	parent.add(bit);
	box(parent, [1.32, 0.07, 1.28], [x, 0.03, z], 0x586568, { castShadow: false, solid: true });
}

function addWelderAndWorkpiece(scene) {
	const stationX = -2.85;
	const workpieceZ = -11.35;
	const welder = new THREE.Group();
	welder.name = 'oxyacetylene-welder';
	welder.position.set(stationX, 0, -13.05);
	welder.userData = {
		name: 'Operario',
		role: 'Soldador oxiacetilénico',
		dialogue: 'Estoy uniendo esta pieza con soldadura oxiacetilénica. Antes de empezar reviso el soplete y mantengo despejada la zona de trabajo.',
		patrol: false,
		baseX: stationX,
		baseZ: -13.05,
		phase: 0,
		legs: [],
		arms: [],
	};
	scene.add(welder);

	box(scene, [0.95, 0.82, 0.62], [stationX, 0.43, workpieceZ], 0x425257, { metalness: 0.35, solid: true });
	box(scene, [1.08, 0.09, 0.72], [stationX, 0.88, workpieceZ], 0x728186, { metalness: 0.58, solid: true });
	box(scene, [0.5, 0.055, 0.2], [stationX, 0.955, workpieceZ], 0xd4dddf, { metalness: 0.82, solid: true });
	box(scene, [0.48, 0.025, 0.035], [stationX, 0.997, workpieceZ + 0.01], 0xf6a43b, { metalness: 0.25, emissive: 0x6b2100 });

	const sparks = new THREE.Group();
	sparks.position.set(stationX, 1.0, workpieceZ);
	for (let i = 0; i < 9; i++) {
		const spark = new THREE.Mesh(
			new THREE.OctahedronGeometry(0.035 + (i % 3) * 0.008, 0),
			new THREE.MeshStandardMaterial({ color: 0xffb43b, emissive: 0xff4a00, emissiveIntensity: 3.2, roughness: 0.38 }),
		);
		spark.castShadow = false;
		spark.userData.phase = i / 9;
		sparks.add(spark);
	}
	scene.add(sparks);
	const arcLight = new THREE.PointLight(0xff8a24, 3.0, 3.2, 2);
	arcLight.position.set(stationX, 1.18, workpieceZ);
	scene.add(arcLight);

	const smokeTextureCanvas = document.createElement('canvas');
	smokeTextureCanvas.width = 64;
	smokeTextureCanvas.height = 64;
	const smokeContext = smokeTextureCanvas.getContext('2d');
	if (!smokeContext) throw new Error('No se pudo crear la textura para el humo de soldadura.');
	const smokeGradient = smokeContext.createRadialGradient(32, 32, 2, 32, 32, 32);
	smokeGradient.addColorStop(0, 'rgba(255,255,255,0.48)');
	smokeGradient.addColorStop(0.38, 'rgba(255,255,255,0.22)');
	smokeGradient.addColorStop(1, 'rgba(255,255,255,0)');
	smokeContext.fillStyle = smokeGradient;
	smokeContext.fillRect(0, 0, 64, 64);
	const smokeTexture = new THREE.CanvasTexture(smokeTextureCanvas);
	const smoke = new THREE.Group();
	smoke.position.set(stationX, 1.02, workpieceZ);
	const smokeParticles = [];
	for (let i = 0; i < 24; i++) {
		const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
			map: smokeTexture,
			color: 0x778080,
			transparent: true,
			opacity: 0,
			depthWrite: false,
			toneMapped: false,
		}));
		sprite.userData.phase = i / 24;
		smoke.add(sprite);
		smokeParticles.push(sprite);
	}
	scene.add(smoke);

	// Asset credit: "009 Male Worker Welder 00" by grewe.juergen, CC BY 4.0.
	// Source: https://sketchfab.com/3d-models/009-male-worker-welder-00-24db1bbbabf349c7a202ac3a894bf939
	const modelUrl = `${import.meta.env.BASE_URL}models/Soldador_Oxyacetileno.glb`;
	new GLTFLoader().load(modelUrl, (gltf) => {
		const model = gltf.scene;
		model.updateMatrixWorld(true);
		let bounds = new THREE.Box3().setFromObject(model);
		const dimensions = bounds.getSize(new THREE.Vector3());
		if (dimensions.y > 0) model.scale.setScalar(STANDARD_CHARACTER_HEIGHT / dimensions.y);
		model.updateMatrixWorld(true);
		bounds = new THREE.Box3().setFromObject(model);
		const center = bounds.getCenter(new THREE.Vector3());
		model.position.set(-center.x, -bounds.min.y, -center.z);
		model.traverse((part) => {
			if (part.isMesh) {
				part.castShadow = true;
				part.receiveShadow = true;
				part.userData.character = welder;
			}
		});
		welder.add(model);
		welder.userData.hasRiggedAnimation = gltf.animations.length > 0 && gltf.skins?.length > 0;
		if (!welder.userData.hasRiggedAnimation) {
			console.info('Soldador_Oxyacetileno.glb no tiene clips ni esqueleto; se animan el arco y las chispas.');
		}
	}, undefined, (error) => console.error('No se pudo cargar Soldador_Oxyacetileno.glb.', error));

	return { welder, weldingEffect: { sparks, arcLight, smoke, smokeParticles } };
}

export function animateWeldingEffect(weldingEffect, time, observerPosition) {
	if (!weldingEffect) return;
	const { sparks, arcLight, smoke, smokeParticles } = weldingEffect;
	for (const spark of sparks.children) {
		const phase = (time * 1.7 + spark.userData.phase) % 1;
		spark.visible = phase < 0.72;
		const progress = phase / 0.72;
		spark.position.set(
			Math.sin(time * 17 + spark.userData.phase * 31) * (0.04 + progress * 0.12),
			progress * 0.52,
			Math.cos(time * 13 + spark.userData.phase * 27) * (0.035 + progress * 0.1),
		);
		spark.scale.setScalar(0.55 + (1 - progress) * 0.8);
	}
	arcLight.intensity = 1.8 + Math.abs(Math.sin(time * 28)) * 2.4;
	const distance = observerPosition ? observerPosition.distanceTo(smoke.position) : 4;
	const proximity = 1 - THREE.MathUtils.smoothstep(distance, 4, 18);
	for (const particle of smokeParticles) {
		const phase = (time * 0.22 + particle.userData.phase) % 1;
		const angle = particle.userData.phase * Math.PI * 2 + time * 0.65 + phase * Math.PI * 2.2;
		const radius = 0.025 + phase * 0.48;
		particle.position.set(
			Math.cos(angle) * radius,
			0.05 + phase * 1.65,
			Math.sin(angle) * radius,
		);
		const size = 0.16 + phase * 0.48;
		particle.scale.set(size * (1 + Math.sin(time * 1.8 + particle.userData.phase * 17) * 0.12), size, 1);
		const fadeInOut = Math.sin(phase * Math.PI);
		particle.material.opacity = (0.04 + proximity * 0.42) * fadeInOut;
	}
}

function addGasPoweredForklift(scene, x, z) {
	// Asset credit: "Forklift Truck" by louis-muir, CC BY 4.0.
	// Source: https://sketchfab.com/3d-models/forklift-truck-060f3f8bc7de4e6ca2f348d414702e9d
	const vehicle = new THREE.Group();
	vehicle.name = 'gas-powered-forklift-vehicle';
	vehicle.position.set(x, 0, z);
	vehicle.userData.homePosition = vehicle.position.clone();
	scene.add(vehicle);
	const blocker = new THREE.Mesh(
		new THREE.BoxGeometry(1.35, 2.1, 3.15),
		new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
	);
	blocker.position.y = 1.05;
	blocker.visible = false;
	blocker.userData.dynamicSolid = true;
	vehicle.add(blocker);

	const modelUrl = `${import.meta.env.BASE_URL}models/Zorra_a_gas.glb`;
	new GLTFLoader().load(modelUrl, (gltf) => {
		const model = gltf.scene;
		model.updateMatrixWorld(true);
		let bounds = new THREE.Box3().setFromObject(model);
		const dimensions = bounds.getSize(new THREE.Vector3());
		const horizontalLength = Math.max(dimensions.x, dimensions.z);
		if (horizontalLength <= 0 || dimensions.y <= 0) {
			console.error('Zorra_a_gas.glb no tiene dimensiones válidas.');
			return;
		}
		// Keep the model's Y-up orientation and face its forks toward the loading gate.
		model.scale.setScalar(3.0 / horizontalLength);
		model.updateMatrixWorld(true);
		bounds = new THREE.Box3().setFromObject(model);
		const center = bounds.getCenter(new THREE.Vector3());
		model.position.set(-center.x, -bounds.min.y, -center.z);
		model.traverse((part) => {
			if (part.isMesh) {
				part.castShadow = true;
				part.receiveShadow = true;
			}
		});
		model.name = 'gas-powered-forklift-sector-10';
		vehicle.add(model);
	}, undefined, (error) => console.error('No se pudo cargar Zorra_a_gas.glb.', error));
	return vehicle;
}

function addWallStorageRack(parent, centerZ) {
	const greenIron = 0x347449;
	const innerX = 8.88;
	const outerX = 9.73;
	const centerX = (innerX + outerX) / 2;
	const length = 9.0;
	const rackHeight = centerZ === 20 ? 5.05 : 4.75;
	const endZ = length / 2;
	const supportZs = [centerZ - endZ, centerZ - 1.5, centerZ + 1.5, centerZ + endZ];
	// Four pairs of upright steel posts connect the four shelf levels.
	for (const x of [innerX, outerX]) for (const z of supportZs) {
		box(parent, [0.075, rackHeight, 0.075], [x, rackHeight / 2, z], greenIron, { metalness: 0.48, solid: true });
	}
	for (const levelY of [1.1, 2.2, 3.3, 4.4]) {
		// Long shelf deck, side rails and cross supports, all painted green.
		box(parent, [0.82, 0.09, length], [centerX, levelY, centerZ], greenIron, { metalness: 0.42, solid: true });
		for (const x of [innerX, outerX]) box(parent, [0.07, 0.11, length], [x, levelY, centerZ], greenIron, { metalness: 0.5, solid: true });
		for (const z of supportZs) box(parent, [0.86, 0.1, 0.08], [centerX, levelY, z], greenIron, { metalness: 0.5, solid: true });
	}
	if (centerZ === 20) addRedBasketsToSectorTenRack(parent, { innerX, outerX, centerX, supportZs });
}

function addRedBasketsToSectorTenRack(parent, rack) {
	loadRedBasketAsset().then(({ scene: asset }) => {
		asset.updateMatrixWorld(true);
		const bounds = new THREE.Box3().setFromObject(asset);
		const size = bounds.getSize(new THREE.Vector3());
		const center = bounds.getCenter(new THREE.Vector3());
		if (size.x <= 0 || size.y <= 0 || size.z <= 0) throw new Error('El modelo no tiene dimensiones válidas.');

		const shelfDepth = 0.82;
		const railWidth = 0.07;
		const usableX = shelfDepth - railWidth;
		const usableZMargin = 0.08;
		const gapX = 0.03;
		const gapZ = 0.05;
		const rowCount = Math.floor((usableX + gapX) / (size.x + gapX));
		if (rowCount < 1 || size.z > 3 - 2 * usableZMargin) {
			throw new Error('Canasto_plástico_rojo.glb no cabe dentro de los cuerpos de la estantería.');
		}
		const stackHeight = 2;
		const levelYs = [1.1, 2.2, 3.3, 4.4];
		const deckThickness = 0.09;
		if (stackHeight * size.y > levelYs[1] - levelYs[0] - deckThickness) {
			throw new Error('La pila de canastos interferiría con la base del nivel superior.');
		}

		const mesh = asset.getObjectByProperty('isMesh', true);
		if (!mesh) throw new Error('Canasto_plástico_rojo.glb no contiene una malla importable.');

		const bayBounds = rack.supportZs.slice(0, -1).map((minZ, index) => ({
			minZ,
			maxZ: rack.supportZs[index + 1],
		})).reverse();
		const basketsPerBay = Math.floor((3 - 2 * usableZMargin + gapZ) / (size.z + gapZ));
		if (basketsPerBay < 1) throw new Error('El canasto es demasiado largo para los cuerpos de la estantería.');

		const placements = [];
		for (const bay of bayBounds) {
			const bayCenterZ = (bay.minZ + bay.maxZ) / 2;
			for (let basketIndex = 0; basketIndex < basketsPerBay; basketIndex++) {
				const z = bayCenterZ + (basketIndex - (basketsPerBay - 1) / 2) * (size.z + gapZ);
				for (let rowIndex = 0; rowIndex < rowCount; rowIndex++) {
					const x = rack.centerX + (rowIndex - (rowCount - 1) / 2) * (size.x + gapX);
					for (let levelIndex = 0; levelIndex < levelYs.length; levelIndex++) {
						const deckTop = levelYs[levelIndex] + deckThickness / 2;
						for (let stackIndex = 0; stackIndex < stackHeight; stackIndex++) {
							placements.push(new THREE.Vector3(
								x - center.x,
								deckTop + (stackIndex + 0.5) * size.y - center.y,
								z - center.z,
							));
						}
					}
				}
			}
		}

		const baskets = new THREE.InstancedMesh(mesh.geometry, mesh.material, placements.length);
		const sourceMatrix = mesh.matrixWorld;
		const placementMatrix = new THREE.Matrix4();
		for (let index = 0; index < placements.length; index++) {
			placementMatrix.makeTranslation(placements[index].x, placements[index].y, placements[index].z);
			placementMatrix.multiply(sourceMatrix);
			baskets.setMatrixAt(index, placementMatrix);
		}
		baskets.instanceMatrix.needsUpdate = true;
		baskets.computeBoundingBox();
		baskets.computeBoundingSphere();
		baskets.castShadow = true;
		baskets.receiveShadow = true;
		baskets.name = 'Canasto_plástico_rojo-sector-10';
		baskets.userData = { model: 'Canasto_plástico_rojo', count: placements.length };
		parent.add(baskets);
	}).catch((error) => {
		console.error('No se pudo cargar Canasto_plástico_rojo.glb en el Sector 10.', error);
	});
}

function addErgonomicChair(parent, x, z) {
	const chair = new THREE.Group();
	chair.position.set(x, 0, z);
	const blocker = new THREE.Mesh(
		new THREE.BoxGeometry(0.75, 1.25, 0.75),
		new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
	);
	blocker.position.set(0, 0.625, 0);
	blocker.visible = false;
	blocker.userData.solid = true;
	chair.add(blocker);
	parent.add(chair);

	loadOfficeChairAsset().then(({ scene: asset }) => {
		const model = asset.clone(true);
		// Local +X points toward the backrest; rotate it toward the desk from each seat.
		model.rotation.y = -Math.PI / 2;
		model.updateMatrixWorld(true);
		let bounds = new THREE.Box3().setFromObject(model);
		const dimensions = bounds.getSize(new THREE.Vector3());
		if (dimensions.y <= 0) throw new Error('El modelo no tiene una altura válida.');
		model.scale.setScalar(1.25 / dimensions.y);
		model.updateMatrixWorld(true);
		bounds = new THREE.Box3().setFromObject(model);
		const center = bounds.getCenter(new THREE.Vector3());
		model.position.set(-center.x, -bounds.min.y, -center.z);
		model.traverse((part) => {
			if (part.isMesh) {
				part.castShadow = true;
				part.receiveShadow = true;
			}
		});
		model.name = 'office-chair-model';
		chair.add(model);
	}).catch((error) => {
		chair.remove(blocker);
		blocker.geometry.dispose();
		blocker.material.dispose();
		console.error('No se pudo cargar Silla_Oficina_1.glb.', error);
	});
}

function addCoffeeTable(parent, x, z) {
	const table = new THREE.Group();
	table.position.set(x, 0, z);
	const wood = 0x795a45;
	box(table, [0.95, 0.1, 0.72], [0, 0.48, 0], wood, { solid: true });
	for (const dx of [-0.36, 0.36]) for (const dz of [-0.25, 0.25]) {
		box(table, [0.075, 0.44, 0.075], [dx, 0.23, dz], 0x59483b, { solid: true });
	}
	parent.add(table);
}

function addDesk(parent, x, z, index, rotationY = 0) {
	const deskHeight = 0.75;
	const desk = new THREE.Group();
	desk.position.set(x, 0, z);
	desk.rotation.y = rotationY;
	const blocker = new THREE.Mesh(
		new THREE.BoxGeometry(1.4, deskHeight, 0.65),
		new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
	);
	blocker.position.y = deskHeight / 2;
	blocker.visible = false;
	blocker.userData.solid = true;
	desk.add(blocker);
	if (!officeDeskAssetPromise) {
		const modelUrl = `${import.meta.env.BASE_URL}models/Escritorio_oficina.glb`;
		officeDeskAssetPromise = new GLTFLoader().loadAsync(modelUrl);
	}
	officeDeskAssetPromise.then(({ scene: asset }) => {
		const model = asset.clone(true);
		model.updateMatrixWorld(true);
		let bounds = new THREE.Box3().setFromObject(model);
		const dimensions = bounds.getSize(new THREE.Vector3());
		if (dimensions.x <= 0 || dimensions.y <= 0 || dimensions.z <= 0) throw new Error('El modelo no tiene dimensiones válidas.');
		model.scale.setScalar(deskHeight / dimensions.y);
		model.updateMatrixWorld(true);
		bounds = new THREE.Box3().setFromObject(model);
		const size = bounds.getSize(new THREE.Vector3());
		const center = bounds.getCenter(new THREE.Vector3());
		model.position.set(-center.x, -bounds.min.y, -center.z);
		blocker.geometry.dispose();
		blocker.geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
		blocker.position.set(0, size.y / 2, 0);
		model.traverse((part) => {
			if (part.isMesh) {
				part.castShadow = true;
				part.receiveShadow = true;
			}
		});
		model.name = `office-desk-model-${index + 1}`;
		desk.add(model);
	}).catch((error) => {
		desk.remove(blocker);
		blocker.geometry.dispose();
		blocker.material.dispose();
		console.error('No se pudo cargar Escritorio_oficina.glb.', error);
	});
	addOfficeMonitor(desk, deskHeight, 0.65);
	addOfficeKeyboard(desk, deskHeight);
	addErgonomicChair(desk, 0.15, index === 2 ? 0.5 : 0.8);
	parent.add(desk);
}

function addOfficeLDesk(scene, x, z) {
	const targetHeight = 1.8;
	const blocker = new THREE.Mesh(
		new THREE.BoxGeometry(1.171, targetHeight, 1.145),
		new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
	);
	blocker.position.set(x, targetHeight / 2, z);
	blocker.visible = false;
	blocker.userData.solid = true;
	scene.add(blocker);

	if (!officeLDeskAssetPromise) {
		// Asset credit: "Office Desk_7_MB" by Mehdi Shahsavan, CC BY 4.0.
		// Source: https://sketchfab.com/3d-models/office-desk-7-mb-18abda12d33b4231aa13f92a291c717e
		const modelUrl = `${import.meta.env.BASE_URL}models/Escritorio_en_L.glb`;
		officeLDeskAssetPromise = new GLTFLoader().loadAsync(modelUrl);
	}
	officeLDeskAssetPromise.then(({ scene: asset }) => {
		const model = asset.clone(true);
		model.rotation.y = Math.PI / 2;
		model.updateMatrixWorld(true);
		let bounds = new THREE.Box3().setFromObject(model);
		const dimensions = bounds.getSize(new THREE.Vector3());
		if (dimensions.y <= 0) throw new Error('El escritorio no tiene una altura vÃ¡lida.');
		model.scale.setScalar(targetHeight / dimensions.y);
		model.updateMatrixWorld(true);
		bounds = new THREE.Box3().setFromObject(model);
		const size = bounds.getSize(new THREE.Vector3());
		const halfWidth = size.x / 2 + 0.1;
		const halfDepth = size.z / 2 + 0.1;
		const centerX = THREE.MathUtils.clamp(x, -9.73 + halfWidth, -0.27 - halfWidth);
		const centerZ = THREE.MathUtils.clamp(z, 15.2 + halfDepth, 24.73 - halfDepth);
		const center = bounds.getCenter(new THREE.Vector3());
		model.position.set(centerX - center.x, -bounds.min.y, centerZ - center.z);
		blocker.geometry.dispose();
		blocker.geometry = new THREE.BoxGeometry(size.x + 0.2, size.y, size.z + 0.2);
		blocker.position.set(centerX, size.y / 2, centerZ);
		model.traverse((part) => {
			if (part.isMesh) {
				part.castShadow = true;
				part.receiveShadow = true;
			}
		});
		model.name = 'office-l-shaped-desk';
		scene.add(model);
	}).catch((error) => {
		scene.remove(blocker);
		blocker.geometry.dispose();
		blocker.material.dispose();
		console.error('No se pudo cargar Escritorio_en_L.glb.', error);
	});
}

function addCeilingFixture(parent, x, z, { color, emissive, intensity }) {
	const diffuser = new THREE.Mesh(
		new THREE.BoxGeometry(1.05, 0.055, 0.38),
		new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: 1.15, roughness: 0.55, toneMapped: false }),
	);
	diffuser.position.set(x, 3.09, z);
	parent.add(diffuser);
	const light = new THREE.PointLight(color, intensity, 7.5, 2);
	light.position.set(x, 2.94, z);
	light.castShadow = false;
	parent.add(light);
}

function addAnthropomorphicBody(parent, { skinColor = 0xd8a37d, clothesColor = 0x356d8a, pantsColor = 0x344148, badgeColor = 0xd8bd77, hardHat = false, vestColor = null, longHair = false, skirt = false } = {}) {
	const skin = material(skinColor, 0.9);
	const clothes = material(clothesColor, 0.78, 0.02);
	const pants = material(pantsColor, 0.86, 0.01);
	const shoes = material(0x252d30, 0.74, 0.04);
	const hair = material(0x392b25, 0.96);
	const faceWhite = material(0xf5eee2, 0.86);
	const eyeDark = material(0x272323, 0.72);
	const faceAccent = material(0x795246, 0.9);
	const parts = (geometry, partMaterial, position, scale = null, target = parent) => {
		const mesh = new THREE.Mesh(geometry, partMaterial);
		mesh.position.set(...position);
		if (scale) mesh.scale.set(...scale);
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		target.add(mesh);
		return mesh;
	};
	const sphere = (radius, partMaterial, position, scale = [1, 1, 1], target = parent) => parts(new THREE.SphereGeometry(radius, 14, 10), partMaterial, position, scale, target);

	// Pelvis and torso give the figure a clear human silhouette.
	parts(new THREE.BoxGeometry(0.48, 0.28, 0.31), pants, [0, 0.79, 0]);
	parts(new THREE.CylinderGeometry(0.29, 0.37, 0.86, 12), clothes, [0, 1.19, 0]);
	parts(new THREE.CylinderGeometry(0.13, 0.14, 0.12, 10), shoes, [0, 0.72, 0]);
	parts(new THREE.CylinderGeometry(0.11, 0.12, 0.2, 10), skin, [0, 1.65, 0]);
	// Jacket/placket, buttons, pockets, and an identification badge.
	parts(new THREE.BoxGeometry(0.045, 0.58, 0.035), material(0xe4ded0, 0.88), [0, 1.19, 0.292]);
	for (const y of [1.4, 1.25, 1.1, 0.95]) sphere(0.025, faceAccent, [0.045, y, 0.32], [1, 1, 0.55]);
	for (const side of [-1, 1]) parts(new THREE.BoxGeometry(0.17, 0.12, 0.035), material(0x4e5c57, 0.82), [side * 0.16, 1.29, 0.285]);
	parts(new THREE.BoxGeometry(0.14, 0.11, 0.035), material(badgeColor, 0.58, 0.04), [0.18, 1.43, 0.28]);
	if (vestColor !== null) {
		const vest = material(vestColor, 0.78);
		parts(new THREE.BoxGeometry(0.42, 0.58, 0.045), vest, [0, 1.19, 0.27]);
		for (const y of [1.02, 1.37]) parts(new THREE.BoxGeometry(0.44, 0.045, 0.05), material(0xe9ddae, 0.66, 0.08), [0, y, 0.296]);
	}
	// Separate upper and lower legs, knees, and shoes.
	const legs = [];
	for (const side of [-1, 1]) {
		const leg = new THREE.Group();
		leg.position.set(side * 0.15, 0.83, 0);
		const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.13, 0.4, 10), pants);
		upper.position.set(0, -0.2, 0);
		upper.castShadow = true;
		leg.add(upper);
		const knee = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), pants);
		knee.position.set(0, -0.41, 0);
		leg.add(knee);
		const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.36, 10), pants);
		lower.position.set(0, -0.6, 0);
		lower.castShadow = true;
		leg.add(lower);
		const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.14, 0.36), shoes);
		shoe.position.set(0, -0.79, 0.07);
		shoe.castShadow = true;
		leg.add(shoe);
		parent.add(leg);
		legs.push(leg);
	}
	if (skirt) parts(new THREE.CylinderGeometry(0.23, 0.39, 0.52, 14), material(0x493d5c, 0.88), [0, 0.66, 0]);
	// Upper arms, elbows, forearms, and hands move as articulated limbs.
	const arms = [];
	for (const side of [-1, 1]) {
		const arm = new THREE.Group();
		arm.position.set(side * 0.34, 1.48, 0);
		const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.105, 0.4, 10), clothes);
		upper.position.set(side * 0.035, -0.2, 0);
		upper.rotation.z = side * -0.08;
		upper.castShadow = true;
		arm.add(upper);
		const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), clothes);
		elbow.position.set(side * 0.07, -0.41, 0);
		arm.add(elbow);
		const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.34, 10), clothes);
		forearm.position.set(side * 0.09, -0.59, 0.015);
		forearm.castShadow = true;
		arm.add(forearm);
		const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), skin);
		hand.position.set(side * 0.1, -0.79, 0.04);
		arm.add(hand);
		parent.add(arm);
		arms.push(arm);
	}
	// Head pivots independently so the visitor can look around before turning their body.
	const head = new THREE.Group();
	head.position.set(0, 1.62, 0);
	parent.add(head);
	sphere(0.25, skin, [0, 0.2, 0], [1, 1, 1], head);
	for (const side of [-1, 1]) {
		sphere(0.065, skin, [side * 0.235, 0.2, 0], [1, 1, 1], head);
		sphere(0.045, faceWhite, [side * 0.087, 0.23, 0.214], [1, 1, 0.7], head);
		sphere(0.024, eyeDark, [side * 0.087, 0.23, 0.249], [1, 1, 0.7], head);
	}
	sphere(0.045, skin, [0, 0.13, 0.244], [0.78, 0.85, 0.8], head);
	parts(new THREE.BoxGeometry(0.1, 0.018, 0.025), faceAccent, [0, 0.05, 0.233], null, head);
	sphere(0.255, hair, [0, 0.37, -0.035], [1, 0.42, 0.88], head);
	parts(new THREE.BoxGeometry(0.18, 0.06, 0.11), hair, [0, 0.29, 0.19], null, head);
	if (longHair) {
		for (const side of [-1, 1]) sphere(0.19, hair, [side * 0.19, -0.12, -0.035], [0.72, 2.15, 0.82], head);
		sphere(0.2, hair, [0, -0.12, -0.12], [1, 1.55, 0.72], head);
	}
	if (hardHat) {
		parts(new THREE.CylinderGeometry(0.29, 0.29, 0.045, 14), material(0xe5ad3e, 0.62), [0, 0.455, 0], null, head);
		parts(new THREE.SphereGeometry(0.235, 14, 8), material(0xe5ad3e, 0.62), [0, 0.49, -0.015], [1, 0.42, 0.9], head);
	}
	return { legs, arms, head };
}

function addCharacter(parent, { name, role, color, position, dialogue, patrol = false }) {
	const group = new THREE.Group();
	group.scale.setScalar(PROCEDURAL_CHARACTER_SCALE);
	group.position.set(...position);
	const hardHat = /operador|técnica|depósito|supervisora/i.test(role);
	const bodyParts = addAnthropomorphicBody(group, {
		clothesColor: color,
		pantsColor: 0x344148,
		badgeColor: hardHat ? 0xe3be60 : 0xd8bd77,
		hardHat,
		vestColor: hardHat ? 0xd89b35 : null,
	});
	group.userData = { name, role, dialogue, patrol, baseX: position[0], baseZ: position[2], phase: Math.random() * Math.PI * 2, ...bodyParts };
	group.traverse((part) => { if (part.isMesh) part.userData.character = group; });
	parent.add(group);
	return group;
}

function poseDanielHandsOnDesk(group, model) {
	model.updateMatrixWorld(true);
	for (const side of ['L', 'R']) {
		const upperArm = model.getObjectByName(`UpperArm${side}`);
		const lowerArm = model.getObjectByName(`LowerArm${side}`);
		const palm = model.getObjectByName(`Palm${side}`);
		if (!upperArm || !lowerArm || !palm) {
			throw new Error(`El modelo de Daniel no contiene los huesos del brazo ${side}.`);
		}

		const handTarget = group.localToWorld(new THREE.Vector3(side === 'L' ? 0.06 : -0.06, 0.65, 0.4));
		const shoulder = upperArm.getWorldPosition(new THREE.Vector3());
		const elbow = lowerArm.getWorldPosition(new THREE.Vector3());
		const armDirection = handTarget.clone().sub(shoulder).normalize();
		const localOrigin = group.localToWorld(new THREE.Vector3());
		const backwardElbowBias = group.localToWorld(new THREE.Vector3(0, -0.035, -0.18)).sub(localOrigin);
		const elbowTarget = shoulder.clone().addScaledVector(armDirection, 0.27).add(backwardElbowBias);
		const upperDelta = new THREE.Quaternion().setFromUnitVectors(
			elbow.sub(shoulder).normalize(),
			elbowTarget.sub(shoulder).normalize(),
		);
		const upperParentRotation = upperArm.parent.getWorldQuaternion(new THREE.Quaternion());
		upperArm.quaternion.premultiply(
			upperParentRotation.clone().invert().multiply(upperDelta).multiply(upperParentRotation),
		);
		model.updateMatrixWorld(true);

		const forearmOrigin = lowerArm.getWorldPosition(new THREE.Vector3());
		const currentPalm = palm.getWorldPosition(new THREE.Vector3());
		const lowerDelta = new THREE.Quaternion().setFromUnitVectors(
			currentPalm.sub(forearmOrigin).normalize(),
			handTarget.clone().sub(forearmOrigin).normalize(),
		);
		const lowerParentRotation = lowerArm.parent.getWorldQuaternion(new THREE.Quaternion());
		lowerArm.quaternion.premultiply(
			lowerParentRotation.clone().invert().multiply(lowerDelta).multiply(lowerParentRotation),
		);
		model.updateMatrixWorld(true);
	}
}

function addImportedOperator(parent, { name, role, position, dialogue, patrol = true, modelFile = 'Hombre_3.glb', forklift = null }) {
	const isDaniel = name === 'Daniel' && modelFile === 'daniel.glb';
	const group = new THREE.Group();
	group.name = isDaniel
		? 'sector-1-daniel'
		: (modelFile === 'Carlos.glb'
		? 'sector-4-carlos'
		: (modelFile === 'Franco.glb'
			? 'sector-10-franco'
			: (patrol ? 'sector-6-operator' : (forklift ? 'sector-10-forklift-operator' : 'sector-10-operator'))));
	group.position.set(...position);
	if (isDaniel) {
		group.position.x += 0.6;
		group.position.y += 0.05;
		group.rotation.y = Math.PI / 2;
	}
	group.userData = {
		name,
		role,
		dialogue,
		patrol,
		baseX: position[0],
		baseZ: position[2],
		phase: Math.random() * Math.PI * 2,
		legs: [],
		arms: [],
		patrolRoute: patrol ? [[position[0], position[2]], [position[0], -14.5], [-8.7, -14.5]] : null,
		forklift,
		forkliftHomePosition: forklift?.userData.homePosition.clone() ?? null,
		forkliftCycle: forklift ? {
			duration: 30,
			seatHeight: 0.28,
			seatOffsetX: 0.06,
			seatOffsetZ: 0.18,
			exitOffsetX: 0.9,
		} : null,
	};
	parent.add(group);

	const modelUrl = `${import.meta.env.BASE_URL}models/${modelFile}`;
	new GLTFLoader().load(modelUrl, (gltf) => {
		const model = gltf.scene;
		model.updateMatrixWorld(true);
		let bounds = new THREE.Box3().setFromObject(model);
		const dimensions = bounds.getSize(new THREE.Vector3());
		if (dimensions.y <= 0) {
			console.error(`${modelFile} no tiene una altura válida.`);
			return;
		}
		const isCarlos = modelFile === 'Carlos.glb';
		const isFranco = modelFile === 'Franco.glb';
		const targetHeight = isCarlos ? 1.65 : STANDARD_CHARACTER_HEIGHT;
		model.scale.setScalar(targetHeight / dimensions.y);
		model.updateMatrixWorld(true);
		bounds = new THREE.Box3().setFromObject(model);
		const center = bounds.getCenter(new THREE.Vector3());
		model.position.set(-center.x, -bounds.min.y, -center.z);
		model.updateMatrixWorld(true);
		const isHombre4Variant = isFranco || isCarlos;
		const headBone = isHombre4Variant || isDaniel ? model.getObjectByName('Head') : null;
		const headWorldScale = headBone?.getWorldScale(new THREE.Vector3());
		let hasSkinnedMesh = false;
		let skinMaterial = null;
		model.traverse((part) => {
			if (part.isMesh) {
				part.castShadow = true;
				part.receiveShadow = true;
				part.frustumCulled = false;
				part.userData.character = group;
				if (modelFile === 'Hombre_3.glb' || modelFile === 'daniel.glb') {
					const materials = Array.isArray(part.material) ? part.material : [part.material];
					for (const entry of materials) {
						if (entry?.name === 'Skin') {
							skinMaterial = entry;
						} else if (isDaniel && (entry?.name === 'Shirt' || entry?.name === 'Shirt2')) {
							entry.color.setHex(0xffffff);
							entry.roughness = 0.82;
							entry.metalness = 0.02;
						} else if (isDaniel && entry?.name === 'Pants') {
							entry.color.setHex(0x202b38);
							entry.roughness = 0.86;
							entry.metalness = 0.02;
						} else if (isDaniel && (entry?.name === 'Hair' || entry?.name === 'Hair2')) {
							entry.color.setHex(0xa8441e);
							entry.roughness = 0.9;
							entry.metalness = 0;
						} else if (entry?.name === 'Shirt' || entry?.name === 'Shirt2' || entry?.name === 'Pants') {
							entry.color.setHex(0x102b45);
							entry.roughness = 0.84;
							entry.metalness = 0.04;
						} else if (entry?.name === 'Shoes') {
							entry.color.setHex(0x68452b);
							entry.roughness = 0.88;
							entry.metalness = 0.08;
						} else if (entry?.name === 'Socks') {
							entry.color.setHex(0x29231d);
							entry.roughness = 0.88;
							entry.metalness = 0.02;
						}
					}
				} else if (isHombre4Variant) {
					const materials = Array.isArray(part.material) ? part.material : [part.material];
					for (const entry of materials) {
						if (entry?.name === 'Shirt' || entry?.name === 'Shirt2' || entry?.name === 'Pants') {
							entry.color.setHex(0x176ba0);
							entry.roughness = 0.82;
							entry.metalness = 0.08;
						} else if (entry?.name === 'Shoes' || entry?.name === 'Socks') {
							entry.color.setHex(0x171a1c);
							entry.roughness = 0.82;
							entry.metalness = 0.12;
						} else if (entry?.name === 'Hair' || entry?.name === 'Hair2') {
							entry.color.setHex(isCarlos ? 0x24160f : 0x654321);
							entry.roughness = 0.9;
							entry.metalness = 0;
						} else if (isCarlos && entry?.name === 'Skin') {
							entry.color.setHex(0xe8c4a0);
							entry.roughness = 0.82;
							entry.metalness = 0;
						}
					}
				}
			}
			if (part.isSkinnedMesh) hasSkinnedMesh = true;
		});
		if (isDaniel && headBone && headWorldScale && skinMaterial) {
			const inverseHeadScale = new THREE.Vector3(
				1 / Math.abs(headWorldScale.x),
				1 / Math.abs(headWorldScale.y),
				1 / Math.abs(headWorldScale.z),
			);
			const baldScalp = new THREE.Mesh(
				new THREE.SphereGeometry(1, 24, 16),
				new THREE.MeshStandardMaterial({ color: skinMaterial.color, roughness: 0.88 }),
			);
			baldScalp.scale.set(
				0.13 * inverseHeadScale.x,
				0.035 * inverseHeadScale.y,
				0.12 * inverseHeadScale.z,
			);
			baldScalp.position.set(0, 0.085 * inverseHeadScale.y, -0.005 * inverseHeadScale.z);
			baldScalp.castShadow = true;
			baldScalp.receiveShadow = true;
			baldScalp.name = 'daniel-prominent-bald-scalp';
			headBone.add(baldScalp);
		}
		if (isFranco && headBone && headWorldScale) {
			const inverseScale = new THREE.Vector3(
				1 / Math.abs(headWorldScale.x),
				1 / Math.abs(headWorldScale.y),
				1 / Math.abs(headWorldScale.z),
			);
			const napeHair = new THREE.Mesh(
				new THREE.SphereGeometry(1, 16, 12),
				new THREE.MeshStandardMaterial({ color: 0x654321, roughness: 0.9 }),
			);
			napeHair.scale.set(0.09 * inverseScale.x, 0.17 * inverseScale.y, 0.05 * inverseScale.z);
			napeHair.position.set(0, -0.07 * inverseScale.y, -0.06 * inverseScale.z);
			napeHair.castShadow = true;
			headBone.add(napeHair);
		}
		model.name = isCarlos ? 'Carlos' : isFranco ? 'Franco' : `${group.name}-model`;
		group.add(model);
		const findActionClip = (name) => gltf.animations.find((clip) => new RegExp(`(?:^|[|_])Man_${name}$`, 'i').test(clip.name));
		const movementClip = isDaniel ? findActionClip('Sitting') : findActionClip(patrol ? 'Walk' : 'Idle');
		group.userData.hasRiggedAnimation = hasSkinnedMesh && Boolean(movementClip);
		if (group.userData.hasRiggedAnimation) {
			const mixer = new THREE.AnimationMixer(model);
			const action = mixer.clipAction(movementClip);
			action.setLoop(THREE.LoopRepeat, Infinity);
			if (isDaniel) {
				action.play();
				mixer.update(4);
				action.paused = true;
				poseDanielHandsOnDesk(group, model);
			} else {
				action.play();
			}
			group.userData.animationMixer = mixer;
			group.userData.animationActions = {
				idle: patrol ? null : action,
				walking: patrol || forklift ? mixer.clipAction(findActionClip('Walk')) : null,
				sitting: forklift ? mixer.clipAction(findActionClip('Sitting')) : null,
			};
			for (const animationAction of Object.values(group.userData.animationActions)) {
				animationAction?.setLoop(THREE.LoopRepeat, Infinity);
			}
			group.userData.currentAnimationAction = action;
		} else {
			console.info(`${modelFile} no tiene el esqueleto o clip de animación esperado.`);
		}
	}, undefined, (error) => console.error(`No se pudo cargar ${modelFile}.`, error));
	return group;
}

function addOfficeWorker(parent, position) {
	const group = new THREE.Group();
	group.name = 'sector-1-office-worker';
	group.position.set(...position);
	group.rotation.y = Math.PI / 2;
	group.userData = {
		name: 'Trabajador_de_oficina',
		role: 'Personal administrativo',
		dialogue: 'Estoy trabajando en la computadora y organizando la documentación de la oficina.',
		patrol: false,
		baseX: position[0],
		baseZ: position[2],
		phase: Math.random() * Math.PI * 2,
		legs: [],
		arms: [],
	};
	parent.add(group);

	const modelUrl = `${import.meta.env.BASE_URL}models/Trabajador_de_oficina.glb`;
	new GLTFLoader().loadAsync(modelUrl).then(({ scene: model }) => {
		model.updateMatrixWorld(true);
		const bounds = new THREE.Box3().setFromObject(model);
		const dimensions = bounds.getSize(new THREE.Vector3());
		if (dimensions.y <= 0 || dimensions.x <= 0 || dimensions.z <= 0) {
			throw new Error('El modelo no tiene dimensiones válidas.');
		}
		model.scale.setScalar(STANDARD_CHARACTER_HEIGHT / dimensions.y);
		model.updateMatrixWorld(true);
		const scaledBounds = new THREE.Box3().setFromObject(model);
		const center = scaledBounds.getCenter(new THREE.Vector3());
		model.position.set(-center.x, -scaledBounds.min.y - 0.25, -center.z);

		const bones = {
			leftThigh: model.getObjectByName('LeftUpLeg_057'),
			leftShin: model.getObjectByName('LeftLeg_058'),
			leftFoot: model.getObjectByName('LeftFoot_059'),
			rightThigh: model.getObjectByName('RightUpLeg_062'),
			rightShin: model.getObjectByName('RightLeg_063'),
			rightFoot: model.getObjectByName('RightFoot_064'),
			leftArm: model.getObjectByName('LeftArm_011'),
			leftForearm: model.getObjectByName('LeftForeArm_012'),
			leftHand: model.getObjectByName('LeftHand_013'),
			rightArm: model.getObjectByName('RightArm_034'),
			rightForearm: model.getObjectByName('RightForeArm_035'),
			rightHand: model.getObjectByName('RightHand_036'),
		};
		const requiredBones = Object.values(bones);
		if (!model.getObjectByProperty('isSkinnedMesh', true) || requiredBones.some((bone) => !bone)) {
			throw new Error('El modelo no contiene la malla esquelética o los huesos necesarios para la pose de trabajo.');
		}
		const rests = Object.fromEntries(Object.entries(bones).map(([key, bone]) => [key, bone.quaternion.clone()]));
		model.traverse((part) => {
			if (part.isMesh) {
				part.castShadow = true;
				part.receiveShadow = true;
				part.frustumCulled = false;
				part.userData.character = group;
			}
		});
		model.name = 'sector-1-office-worker-model';
		group.add(model);
		group.userData.officeWorkerCycle = { bones, rests, phase: group.userData.phase };
		group.userData.hasRiggedAnimation = true;
		animateOfficeWorker(group, 0);
	}).catch((error) => console.error('No se pudo preparar Trabajador_de_oficina.glb.', error));

	return group;
}

function animateOfficeWorker(character, time) {
	const cycle = character.userData.officeWorkerCycle;
	if (!cycle) return;
	const typing = Math.sin(time * 8 + cycle.phase);
	const poses = {
		leftThigh: [-1.25 + Math.PI, 0, 0],
		leftShin: [-1.35, 0, 0],
		leftFoot: [-0.1, 0, 0],
		rightThigh: [-1.25 + Math.PI, 0, 0],
		rightShin: [-1.35, 0, 0],
		rightFoot: [-0.1, 0, 0],
		leftArm: [0.75, 0, -1.35],
		leftForearm: [-0.05, 0, -0.08],
		leftHand: [0, 0, 0.03 * typing],
		rightArm: [0.75, 0, 1.35],
		rightForearm: [-0.05, 0, 0.08],
		rightHand: [0, 0, -0.08 * typing],
	};
	for (const [key, angles] of Object.entries(poses)) {
		const bone = cycle.bones[key];
		const rest = cycle.rests[key];
		const movement = new THREE.Quaternion().setFromEuler(new THREE.Euler(...angles, 'XYZ'));
		bone.quaternion.copy(rest).multiply(movement);
	}
}

function smoothStep(from, to, time) {
	const amount = THREE.MathUtils.clamp((time - from) / (to - from), 0, 1);
	return amount * amount * (3 - 2 * amount);
}

function addDrillPressTable(scene, x, z, includeDrill = true) {
	const tableHeight = 0.7;
	const tableWidth = 1.25;
	const tableDepth = 0.85;
	const topThickness = 0.08;
	const frame = 0x59666a;
	box(scene, [tableWidth, topThickness, tableDepth], [x, tableHeight - topThickness / 2, z], 0x9aa6a8, { metalness: 0.82, roughness: 0.32, solid: true });
	for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
		box(scene, [0.055, tableHeight - topThickness, 0.055], [x + dx * (tableWidth / 2 - 0.075), (tableHeight - topThickness) / 2, z + dz * (tableDepth / 2 - 0.075)], frame, { metalness: 0.72, solid: true });
	}
	box(scene, [tableWidth - 0.14, 0.055, 0.055], [x, 0.32, z - tableDepth / 2 + 0.075], frame, { metalness: 0.72, solid: true });
	box(scene, [tableWidth - 0.14, 0.055, 0.055], [x, 0.32, z + tableDepth / 2 - 0.075], frame, { metalness: 0.72, solid: true });
	if (!includeDrill) return;
	// Asset credit: "Vertical Drill 4K [Downloadable]" by adyatttt, CC BY 4.0.
	// Source: https://sketchfab.com/3d-models/vertical-drill-4k-downloadable-9f7368f0546a4f18907d9f3a20495b9d
	const modelUrl = `${import.meta.env.BASE_URL}models/Agujereadora_de_banco.glb`;
	new GLTFLoader().load(modelUrl, (gltf) => {
		const model = gltf.scene;
		model.updateMatrixWorld(true);
		let bounds = new THREE.Box3().setFromObject(model);
		const originalHeight = bounds.getSize(new THREE.Vector3()).y;
		if (originalHeight <= 0) return;
		// The table is 0.7 m high; a 1.0 m press makes the full station 1.7 m,
		// close to the operator's 1.78 m standard height.
		model.scale.setScalar(1.0 / originalHeight);
		model.updateMatrixWorld(true);
		bounds = new THREE.Box3().setFromObject(model);
		const center = bounds.getCenter(new THREE.Vector3());
		model.position.set(-center.x, tableHeight - bounds.min.y, -center.z);
		model.traverse((part) => {
			if (part.isMesh) {
				part.castShadow = true;
				part.receiveShadow = true;
			}
		});
		const drillMount = new THREE.Group();
		drillMount.position.set(x, 0, z);
		drillMount.add(model);
		scene.add(drillMount);
	}, undefined, (error) => console.error('No se pudo cargar Agujereadora_de_banco.glb.', error));
}

function addDrillPressAudio(scene, audioListener, x, z) {
	if (!audioListener) return null;
	const sound = new THREE.PositionalAudio(audioListener);
	sound.position.set(x, 1.35, z);
	sound.setDistanceModel('inverse');
	sound.setRefDistance(2.5);
	sound.setRolloffFactor(1.35);
	sound.setMaxDistance(18);
	scene.add(sound);
	let playRequested = false;
	let fadeTimeout = null;
	const targetVolume = 0.36;
	const fadeVolume = (volume) => {
		const gain = sound.gain?.gain;
		if (!gain) {
			sound.setVolume(volume);
			return;
		}
		const now = audioListener.context.currentTime;
		gain.cancelScheduledValues(now);
		gain.setValueAtTime(gain.value, now);
		gain.linearRampToValueAtTime(volume, now + 0.3);
	};
	new THREE.AudioLoader().load(drillSoundUrl, (buffer) => {
		sound.setBuffer(buffer);
		sound.setLoop(true);
		sound.setVolume(playRequested ? 0 : targetVolume);
		if (playRequested) {
			sound.play();
			fadeVolume(targetVolume);
		}
	}, undefined, (error) => console.error('No se pudo cargar Taladro_eléctrico.mp3.', error));
	return {
		play() {
			playRequested = true;
			if (fadeTimeout !== null) window.clearTimeout(fadeTimeout);
			fadeTimeout = null;
			if (sound.buffer && !sound.isPlaying) {
				sound.setVolume(0);
				sound.play();
			}
			if (sound.isPlaying) fadeVolume(targetVolume);
		},
		pause() {
			playRequested = false;
			if (!sound.isPlaying) return;
			fadeVolume(0);
			if (fadeTimeout !== null) window.clearTimeout(fadeTimeout);
			fadeTimeout = window.setTimeout(() => {
				fadeTimeout = null;
				if (!playRequested && sound.isPlaying) {
					sound.pause();
					sound.setVolume(targetVolume);
				}
			}, 350);
		},
	};
}

function addOfficeAudio(scene, audioListener) {
	if (!audioListener) return null;
	const sound = new THREE.Audio(audioListener);
	sound.setLoop(true);
	sound.setVolume(0.24);
	scene.add(sound);
	let playRequested = false;
	new THREE.AudioLoader().load(officeSoundUrl, (buffer) => {
		sound.setBuffer(buffer);
		if (playRequested) sound.play();
	}, undefined, (error) => console.error('No se pudo cargar Oficina1.mp3.', error));
	return {
		play() {
			playRequested = true;
			if (sound.buffer && !sound.isPlaying) sound.play();
		},
		pause() {
			playRequested = false;
			if (sound.isPlaying) sound.pause();
		},
	};
}

function addDrillPressOperator(parent, position, station) {
	const group = new THREE.Group();
	group.name = 'sector-3-drill-operator';
	group.position.set(...position);
	group.rotation.y = -Math.PI / 2;
	group.userData = {
		name: 'Raul',
		role: 'Operario de agujereadora',
		dialogue: 'Tomo con la mano izquierda una pieza del lado derecho de la mesa, la apoyo bajo la mecha y acciono las palancas con la derecha. Al terminar la reviso y la dejo en el lado derecho de la mesa.',
		drillRunning: true,
		patrol: false,
		baseX: position[0],
		baseZ: position[2],
		phase: 0,
		legs: [],
		arms: [],
	};
	parent.add(group);

	const workpiece = new THREE.Mesh(
		new THREE.BoxGeometry(0.28, 0.025, 0.2),
		material(0xbfcacc, 0.28, 0.86),
	);
	workpiece.castShadow = true;
	workpiece.receiveShadow = true;
	workpiece.position.set(station.x, station.y + 0.0125, station.z - 0.3);
	parent.add(workpiece);

	const modelUrl = `${import.meta.env.BASE_URL}models/Hombre_2.glb`;
	new GLTFLoader().load(modelUrl, (gltf) => {
		const model = gltf.scene;
		model.updateMatrixWorld(true);
		let bounds = new THREE.Box3().setFromObject(model);
		const dimensions = bounds.getSize(new THREE.Vector3());
		if (dimensions.y <= 0) {
			console.error('Hombre_2.glb no tiene una altura válida.');
			return;
		}
		model.scale.setScalar(STANDARD_CHARACTER_HEIGHT / dimensions.y);
		model.updateMatrixWorld(true);
		bounds = new THREE.Box3().setFromObject(model);
		const center = bounds.getCenter(new THREE.Vector3());
		model.position.set(-center.x, -bounds.min.y, -center.z);
		model.updateMatrixWorld(true);
		const findBone = (pattern) => {
			let result = null;
			model.traverse((part) => {
				if (!result && part.isBone && pattern.test(part.name)) result = part;
			});
			return result;
		};
		const bones = {
			leftArm: findBone(/^(?:UpperArmL|UpperArm\.L|LeftArm_)/),
			leftForearm: findBone(/^(?:LowerArmL|LowerArm\.L|LeftForeArm_)/),
			rightArm: findBone(/^(?:UpperArmR|UpperArm\.R|RightArm_)/),
			rightForearm: findBone(/^(?:LowerArmR|LowerArm\.R|RightForeArm_)/),
			leftPalm: findBone(/^(?:PalmL|Palm\.L)/),
			rightPalm: findBone(/^(?:PalmR|Palm\.R)/),
			leftFoot: findBone(/^(?:FootL|Foot\.L)/),
			rightFoot: findBone(/^(?:FootR|Foot\.R)/),
			head: findBone(/^Head$/),
		};
		const workwearColors = {
			Shirt: 0x176ba0,
			Shirt2: 0x176ba0,
			Pants: 0x176ba0,
			Shoes: 0x252a2d,
			Socks: 0x252a2d,
		};
		model.traverse((part) => {
			if (part.isMesh) {
				part.castShadow = true;
				part.receiveShadow = true;
				part.frustumCulled = false;
				part.userData.character = group;
				const materials = Array.isArray(part.material) ? part.material : [part.material];
				for (const entry of materials) {
					const color = workwearColors[entry?.name];
					if (color === undefined) continue;
					entry.color.setHex(color);
					entry.roughness = 0.82;
					entry.metalness = entry.name === 'Shoes' ? 0.22 : 0.08;
					entry.needsUpdate = true;
				}
			}
		});
		const getAccessoryScale = (bone) => {
			const worldScale = bone.getWorldScale(new THREE.Vector3());
			return 1 / Math.max(Math.abs(worldScale.x), Math.abs(worldScale.y), Math.abs(worldScale.z));
		};
		const cottonGlove = new THREE.MeshStandardMaterial({ color: 0xd6c9a4, roughness: 0.94 });
		const safetyToe = new THREE.MeshStandardMaterial({ color: 0x929b9c, metalness: 0.45, roughness: 0.42 });
		for (const palm of [bones.leftPalm, bones.rightPalm]) {
			if (!palm) continue;
			const accessoryScale = getAccessoryScale(palm);
			const glove = new THREE.Group();
			const mitten = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), cottonGlove);
			mitten.scale.set(0.038 * accessoryScale, 0.032 * accessoryScale, 0.048 * accessoryScale);
			mitten.position.set(0, -0.01 * accessoryScale, 0.012 * accessoryScale);
			mitten.castShadow = true;
			glove.add(mitten);
			const thumb = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), cottonGlove);
			thumb.scale.set(0.018 * accessoryScale, 0.024 * accessoryScale, 0.028 * accessoryScale);
			thumb.position.set(0.03 * accessoryScale, -0.004 * accessoryScale, 0.003 * accessoryScale);
			thumb.castShadow = true;
			glove.add(thumb);
			palm.add(glove);
		}
		for (const foot of [bones.leftFoot, bones.rightFoot]) {
			if (!foot) continue;
			const accessoryScale = getAccessoryScale(foot);
			const toeCap = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), safetyToe);
			toeCap.scale.set(0.03 * accessoryScale, 0.018 * accessoryScale, 0.036 * accessoryScale);
			toeCap.position.set(0, -0.008 * accessoryScale, 0.024 * accessoryScale);
			toeCap.castShadow = true;
			foot.add(toeCap);
		}
		model.name = 'hombre-2-drill-operator-model';
		group.add(model);
		const rests = Object.fromEntries(Object.entries(bones).map(([key, bone]) => [key, bone?.quaternion.clone()]));
		group.userData.drillCycle = { bones, rests, workpiece, station, duration: 48, model, running: group.userData.drillRunning, timeOffset: 0 };
		group.userData.hasRiggedAnimation = Boolean(bones.leftArm && bones.leftForearm && bones.rightArm && bones.rightForearm);
		if (!group.userData.hasRiggedAnimation) {
			console.warn('No se encontraron todos los huesos de brazos en Hombre_2.glb.');
		}
	}, undefined, (error) => console.error('No se pudo cargar Hombre_2.glb para el sector 3.', error));
	return group;
}

export function setDrillPressRunning(character, running, time = 0) {
	if (!character) return;
	character.userData.drillRunning = running;
	const cycle = character.userData.drillCycle;
	if (!cycle) return;
	cycle.running = running;
	if (running) {
		cycle.timeOffset = time;
		return;
	}
	for (const [key, bone] of Object.entries(cycle.bones)) {
		const rest = cycle.rests[key];
		if (bone && rest) bone.quaternion.copy(rest);
	}
	cycle.workpiece.position.set(cycle.station.x, cycle.station.y + 0.0125, cycle.station.z + 0.3);
	cycle.workpiece.rotation.set(0, 0, 0);
}

function animateDrillPressOperator(character, time) {
	const cycle = character.userData.drillCycle;
	if (!cycle || !cycle.running) return;
	const elapsed = Math.max(0, time - cycle.timeOffset);
	const t = ((elapsed % cycle.duration) + cycle.duration) % cycle.duration;
	const leftReach = smoothStep(0, 3, t) * (1 - smoothStep(4, 8, t));
	const leftPlace = smoothStep(4, 8, t) * (1 - smoothStep(8, 10, t));
	const leftInspect = smoothStep(40, 42, t) * (1 - smoothStep(44, 46, t));
	const leftTransfer = smoothStep(44, 46, t) * (1 - smoothStep(46, 47, t));
	const rightReachLever = smoothStep(8, 11, t) * (1 - smoothStep(39, 40, t));
	const rightReleaseLever = smoothStep(39, 40, t);
	const rightReceive = smoothStep(44, 46, t) * (1 - smoothStep(46, 47, t));
	const rightReturn = smoothStep(46, 48, t);
	const drilling = smoothStep(11, 12, t) * (1 - smoothStep(39, 40, t));
	const leverCycle = t >= 12 && t < 39 ? Math.sin(((t - 12) / 3) * Math.PI * 2) : 0;
	const rightPress = drilling * (0.5 + 0.5 * leverCycle);
	const poses = {
		leftArm: [
			0.12 * leftReach + 0.1 * leftPlace - 0.18 * leftInspect - 0.12 * leftTransfer,
			0.04 * leftReach,
			0.62 * leftReach + 0.34 * leftPlace + 0.56 * leftInspect + 0.42 * leftTransfer,
		],
		leftForearm: [
			-0.18 * leftReach - 0.3 * leftPlace - 0.58 * leftInspect - 0.34 * leftTransfer,
			0,
			-0.18 * leftReach - 0.12 * leftPlace - 0.24 * leftInspect - 0.16 * leftTransfer,
		],
		rightArm: [
			-0.12 * rightReachLever - 0.2 * rightPress - 0.1 * rightReleaseLever - 0.12 * rightReceive - 0.16 * rightReturn,
			0.08 * rightReachLever,
			-0.5 * rightReachLever - 0.18 * rightPress + 0.3 * rightReceive + 0.48 * rightReturn,
		],
		rightForearm: [
			0.25 * rightReachLever + 0.44 * rightPress - 0.3 * rightReleaseLever - 0.18 * rightReceive - 0.18 * rightReturn,
			0,
			0.16 * rightReachLever + 0.14 * rightPress + 0.18 * rightReceive + 0.24 * rightReturn,
		],
		head: [-0.12 * leftInspect, 0, 0.08 * leftInspect],
	};
	for (const [key, angles] of Object.entries(poses)) {
		const bone = cycle.bones[key];
		const rest = cycle.rests[key];
		if (!bone || !rest) continue;
		const gesture = new THREE.Quaternion().setFromEuler(new THREE.Euler(...angles, 'XYZ'));
		bone.quaternion.copy(rest).multiply(gesture);
	}

	const y = cycle.station.y + 0.0125;
	const start = new THREE.Vector3(cycle.station.x, y, cycle.station.z + 0.3);
	const center = new THREE.Vector3(cycle.station.x, y, cycle.station.z);
	const inspection = new THREE.Vector3(character.position.x - 0.24, 1.48, character.position.z + 0.08);
	const transfer = new THREE.Vector3(character.position.x - 0.16, 1.38, character.position.z + 0.2);
	if (t < 4) cycle.workpiece.position.copy(start);
	else if (t < 8) cycle.workpiece.position.copy(start).lerp(center, smoothStep(4, 8, t));
	else if (t < 39.5) cycle.workpiece.position.copy(center);
	else if (t < 42) cycle.workpiece.position.copy(center).lerp(inspection, smoothStep(40, 42, t));
	else if (t < 44) cycle.workpiece.position.copy(inspection);
	else if (t < 46) cycle.workpiece.position.copy(inspection).lerp(transfer, smoothStep(44, 46, t));
	else if (t < 47) cycle.workpiece.position.copy(transfer).lerp(start, smoothStep(46, 47, t));
	else cycle.workpiece.position.copy(start);
	cycle.workpiece.visible = true;
	cycle.workpiece.position.y += drilling * Math.max(0, leverCycle) * 0.012;
	cycle.workpiece.rotation.x = leftInspect * 0.18;
	cycle.workpiece.rotation.z = rightReceive * 0.12;
}

export function addSceneContent(scene, audioListener) {
	const hemisphere = new THREE.HemisphereLight(0xeaf4ff, 0x4c4640, 2.1);
	scene.add(hemisphere);
	const sun = new THREE.DirectionalLight(0xfff0d5, 3.2);
	sun.position.set(-12, 25, 18);
	sun.castShadow = true;
	sun.shadow.mapSize.set(2048, 2048);
	sun.shadow.camera.left = -18;
	sun.shadow.camera.right = 18;
	sun.shadow.camera.top = 32;
	sun.shadow.camera.bottom = -32;
	sun.shadow.bias = -0.0002;
	scene.add(sun);

	const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 50).rotateX(-Math.PI / 2), material(0x7e8583, 0.98));
	floor.receiveShadow = true;
	floor.name = 'floor';
	scene.add(floor);
	const officeAudio = addOfficeAudio(scene, audioListener);
	const carpet = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 9.8).rotateX(-Math.PI / 2), material(0x536f71, 0.98));
	carpet.position.set(-5, 0.012, 20);
	carpet.receiveShadow = true;
	scene.add(carpet);

	// Divisiones modulares de 10 x 10 m sobre el piso.
	const labelPositions = [
		[-5, 20], [-5, 10], [-5, 0], [-5, -10], [-5, -20],
		[5, -20], [5, -10], [5, 0], [5, 10], [5, 20],
	];
	for (const [x, z] of labelPositions) {
		const panel = new THREE.Mesh(new THREE.PlaneGeometry(9.92, 9.92).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd3d4ca, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
		panel.position.set(x, 0.02, z);
		scene.add(panel);
	}
	const markingMaterial = material(0xe2c47a, 0.88);
	for (let x = -10; x <= 10; x += 10) {
		const line = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.025, 50), markingMaterial);
		line.position.set(x, 0.025, 0);
		scene.add(line);
	}
	for (let z = -25; z <= 25; z += 10) {
		const line = new THREE.Mesh(new THREE.BoxGeometry(20, 0.025, 0.07), markingMaterial);
		line.position.set(0, 0.025, z);
		scene.add(line);
	}

	// Envolvente y fachada frontal abierta con portón peatonal doble.
	const wall = 0x777f80;
	box(scene, [0.34, 7.4, 50], [-10, 3.7, 0], wall, { solid: true });
	box(scene, [0.34, 7.4, 50], [10, 3.7, 0], wall, { solid: true });
	box(scene, [20, 7.4, 0.34], [0, 3.7, -25], wall, { solid: true });
	box(scene, [3.8, 7.4, 0.34], [-8.1, 3.7, 25], wall, { solid: true });
	const vehicleGateWidth = 6.5;
	const vehicleGateCenter = 6.25;
	const vehicleGateLeft = vehicleGateCenter - vehicleGateWidth / 2;
	const vehicleGateRight = vehicleGateCenter + vehicleGateWidth / 2;
	const frontWallEnd = -3.8;
	box(scene, [vehicleGateLeft - frontWallEnd, 7.4, 0.34], [(vehicleGateLeft + frontWallEnd) / 2, 3.7, 25], wall, { solid: true });
	box(scene, [10 - vehicleGateRight, 7.4, 0.34], [(10 + vehicleGateRight) / 2, 3.7, 25], wall, { solid: true });
	box(scene, [2.6, 3.1, 0.34], [-5, 5.85, 25], 0x687275);
	// Vano frontal de 4,5 m y cortina enrollable abierta para el ingreso y egreso de vehículos.
	box(scene, [vehicleGateWidth, 2.9, 0.34], [vehicleGateCenter, 5.95, 25], 0x687275);
	for (const x of [vehicleGateLeft, vehicleGateRight]) box(scene, [0.13, 4.5, 0.3], [x, 2.25, 24.72], 0x4b5a5e, { metalness: 0.55, solid: true });
	const shutterRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, vehicleGateWidth, 18), material(0x778486, 0.5, 0.65));
	shutterRoll.rotation.z = Math.PI / 2;
	shutterRoll.position.set(vehicleGateCenter, 4.65, 24.72);
	shutterRoll.castShadow = true;
	scene.add(shutterRoll);
	// Acceso interno desde las oficinas al sector 2, con vano central.
	box(scene, [4.2, 3.1, 0.2], [-7.9, 1.55, 15], 0x969d98, { solid: true });
	box(scene, [3.8, 3.1, 0.2], [-1.9, 1.55, 15], 0x969d98, { solid: true });
	// Paños acanalados en los muros laterales.
	for (let z = -23; z <= 23; z += 2) {
		box(scene, [0.06, 6.8, 0.055], [-9.81, 3.55, z], 0x929898, { castShadow: false });
		box(scene, [0.06, 6.8, 0.055], [9.81, 3.55, z], 0x929898, { castShadow: false });
	}
	// Puerta doble metálica de la administración, abierta hacia el frente.
	for (const [x, angle] of [[-6.27, -0.64], [-3.73, 0.64]]) {
		const leaf = box(scene, [1.15, 4.2, 0.16], [x, 2.15, 24.72], 0x3e4b4f, { metalness: 0.48 });
		leaf.rotation.y = angle;
		for (const dx of [-0.36, 0, 0.36]) {
			const rib = box(scene, [0.045, 3.95, 0.045], [x + dx, 2.15, 24.61], 0x849091, { metalness: 0.6, castShadow: false });
			rib.rotation.y = angle;
		}
	}
	textPanel(scene, 'ADMINISTRACIÓN', [-5, 5.2, 24.78], 3.5, 0.72);
	const entranceBellEffect = addEntranceBell(scene);

	// Techo parabólico y cabreadas de hierro a lo largo de los 50 m.
	const roofVertices = [];
	const roofIndices = [];
	const widthSegments = 24;
	const lengthSegments = 50;
	for (let zi = 0; zi <= lengthSegments; zi++) {
		const z = -25 + zi;
		for (let xi = 0; xi <= widthSegments; xi++) {
			const x = -10 + (20 * xi) / widthSegments;
			const y = 8.1 + 2.55 * (1 - (x / 10) ** 2);
			roofVertices.push(x, y, z);
		}
	}
	for (let zi = 0; zi < lengthSegments; zi++) for (let xi = 0; xi < widthSegments; xi++) {
		const a = zi * (widthSegments + 1) + xi;
		const b = a + widthSegments + 1;
		roofIndices.push(a, b, a + 1, b, b + 1, a + 1);
	}
	const roofGeometry = new THREE.BufferGeometry();
	roofGeometry.setAttribute('position', new THREE.Float32BufferAttribute(roofVertices, 3));
	roofGeometry.setIndex(roofIndices);
	roofGeometry.computeVertexNormals();
	const roof = new THREE.Mesh(roofGeometry, new THREE.MeshStandardMaterial({ color: 0x9ca6a4, roughness: 0.52, metalness: 0.28, side: THREE.DoubleSide, transparent: true, opacity: 0.2, depthWrite: false }));
	roof.receiveShadow = true;
	scene.add(roof);
	const trussColor = 0x46565b;
	for (let z = -25; z <= 25; z += 5) {
		const arc = [];
		for (let x = -10; x <= 10; x += 2) arc.push([x, 8.06 + 2.55 * (1 - (x / 10) ** 2), z]);
		for (let i = 0; i < arc.length - 1; i++) beam(scene, arc[i], arc[i + 1], 0.095, trussColor, 7);
		beam(scene, [-10, 8, z], [10, 8, z], 0.075, trussColor, 6);
		for (let i = 0; i < 10; i++) {
			const x1 = -10 + i * 2;
			const x2 = x1 + 2;
			const y1 = 8.06 + 2.55 * (1 - (x1 / 10) ** 2);
			const y2 = 8.06 + 2.55 * (1 - (x2 / 10) ** 2);
			beam(scene, [x1, y1, z], [x1 + 1, 8.02, z], 0.045, trussColor, 5);
			beam(scene, [x1 + 1, 8.02, z], [x2, y2, z], 0.045, trussColor, 5);
		}
	}
	for (let x = -8; x <= 8; x += 4) beam(scene, [x, 8.2 + 2.5 * (1 - (x / 10) ** 2), -25], [x, 8.2 + 2.5 * (1 - (x / 10) ** 2), 25], 0.055, 0x718082, 5);

	// Oficina: alfombra, recepción, sofá y cinco puestos de trabajo.
	box(scene, [0.18, 3.2, 9.5], [-0.08, 1.6, 20], 0x9a9d92, { solid: true });
	// Puerta centrada en la pared del fondo de oficinas hacia el pasillo del sector 2.
	box(scene, [4.275, 3.2, 0.18], [-7.6375, 1.6, 15.1], 0x9a9d92, { solid: true });
	box(scene, [4.275, 3.2, 0.18], [-2.3625, 1.6, 15.1], 0x9a9d92, { solid: true });
	for (const x of [-5.53, -4.47]) box(scene, [0.12, 2.28, 0.28], [x, 1.14, 15.1], 0x80664f, { metalness: 0.08, solid: true });
	box(scene, [1.18, 0.16, 0.28], [-5, 2.34, 15.1], 0x80664f, { metalness: 0.08 });
	const officeDoorHinge = new THREE.Group();
	officeDoorHinge.position.set(-5.47, 0, 15.1);
	const officeDoorLeaf = box(officeDoorHinge, [0.94, 2.06, 0.065], [0.47, 1.03, 0], 0x896c50, { metalness: 0.04 });
	officeDoorLeaf.userData.dynamicSolid = true;
	box(officeDoorHinge, [0.045, 0.16, 0.055], [0.88, 1.03, 0.055], 0xc2a25c, { metalness: 0.38, castShadow: false });
	scene.add(officeDoorHinge);
	const officeDoor = { hinge: officeDoorHinge, leaf: officeDoorLeaf, axis: 'z', positiveOpenAngle: Math.PI / 2, negativeOpenAngle: -Math.PI / 2, openSide: 0, x: -5, z: 15.1 };
	box(scene, [0.18, 3.2, 5.1], [-9.75, 1.6, 22.4], 0x9a9d92, { solid: true });
	box(scene, [0.18, 3.2, 2.4], [-9.75, 1.6, 17.9], 0x9a9d92, { solid: true });
	box(scene, [0.16, 3.2, 1.7], [-9.75, 1.6, 19.95], 0x9a9d92, { solid: true });
	addOfficeAirConditioner(scene);
	addOfficeElectricalPanel(scene);
	box(scene, [2.6, 0.9, 0.14], [-6.2, 0.48, 22.65], 0x80664f, { solid: true });
	box(scene, [2.3, 0.16, 0.9], [-6.2, 0.98, 22.65], 0x8b7059, { solid: true });
	addReceptionSofa(scene, -9.05, 19.8);
	addCoffeeTable(scene, -7.65, 19.8);
	const twoDeskGroup = [-8.7, -6.9];
	twoDeskGroup.forEach((x, index) => addDesk(scene, x, 16.1, index));
	const threeDeskGroup = [18.4, 20.6];
	threeDeskGroup.forEach((z, index) => addDesk(scene, -0.72, z, index + 2, -Math.PI / 2));
	addOfficeLDesk(scene, -0.95, 23.95);
	for (const [i, color] of [0xb94f3e, 0xd19b44, 0x4f7f8c, 0x71835b].entries()) {
		box(scene, [1.35, 0.78, 0.08], [-3.25 + (i % 2) * 1.8, 3.3 + Math.floor(i / 2) * 1.05, 24.58], color, { castShadow: false });
	}
	// Baños, vestuarios y duchas simplificados en el segundo módulo.
	// Sector 2: pasillo longitudinal y sanitario/vestuario de mujeres.
	const corridor = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 9.6).rotateX(-Math.PI / 2), material(0xb5aa91, 0.96));
	corridor.position.set(-5, 0.026, 10.1);
	corridor.receiveShadow = true;
	scene.add(corridor);
	// Keep the corridor wall open at the women's door so the trigger and passage are reachable.
	box(scene, [0.14, 2.65, 8.05], [-5.88, 1.325, 9.175], 0x929995, { solid: true });
	box(scene, [0.14, 2.65, 0.88], [-5.88, 1.325, 14.56], 0x929995, { solid: true });
	box(scene, [0.14, 2.65, 9.8], [-4.12, 1.325, 10.05], 0x929995, { solid: true });
	// La pared al final del pasillo se abre para dar acceso al taller del sector 3.
	box(scene, [4.2, 3.1, 0.16], [-7.75, 1.55, 5.1], 0x929995, { solid: true });
	box(scene, [4.2, 3.1, 0.16], [-2.25, 1.55, 5.1], 0x929995, { solid: true });
	box(scene, [0.1, 2.1, 0.08], [-5.66, 1.05, 5.1], 0x7a5a3c, { solid: true });
	box(scene, [0.1, 2.1, 0.08], [-4.34, 1.05, 5.1], 0x7a5a3c, { solid: true });
	box(scene, [1.42, 0.12, 0.08], [-5, 2.18, 5.1], 0x7a5a3c, { castShadow: false });
	const workshopDoorHinge = new THREE.Group();
	workshopDoorHinge.position.set(-5.61, 0, 5.1);
	const workshopDoorLeaf = box(workshopDoorHinge, [1.2, 2.08, 0.1], [0.6, 1.04, 0], 0x805c3d, { solid: true });
	workshopDoorLeaf.userData.dynamicSolid = true;
	box(workshopDoorHinge, [0.045, 1.35, 0.035], [0.25, 1.04, 0.065], 0x9b7856, { castShadow: false });
	const doorHandle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), material(0xc2a25c, 0.38, 0.7));
	doorHandle.position.set(1.08, 1.03, 0.08);
	workshopDoorHinge.add(doorHandle);
	scene.add(workshopDoorHinge);
	const workshopDoor = { hinge: workshopDoorHinge, leaf: workshopDoorLeaf, axis: 'z', positiveOpenAngle: Math.PI / 2, negativeOpenAngle: -Math.PI / 2, openSide: 0, x: -5, z: 5.1 };
	textPanel(scene, 'ACCESO TALLER', [-5, 2.55, 5.0], 2.0, 0.46);

	// Baño de mujeres a la izquierda del pasillo, con puerta de acceso.
	const womenFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 9.55).rotateX(-Math.PI / 2), material(0xc6c9c4, 0.88));
	womenFloor.position.set(-7.8, 0.028, 10.05);
	womenFloor.receiveShadow = true;
	scene.add(womenFloor);
	box(scene, [0.14, 2.65, 9.8], [-9.72, 1.325, 10.05], 0x929995, { solid: true });
	box(scene, [3.84, 2.65, 0.14], [-7.8, 1.325, 5.18], 0x929995, { solid: true });
	// Standard 0.82 × 2.05 m frosted-glass door, shifted farther into the corridor.
	const womenDoorHinge = new THREE.Group();
	womenDoorHinge.position.set(-5.86, 0, 13.28);
	const womenDoorLeaf = new THREE.Mesh(
		new THREE.BoxGeometry(0.07, 2.4, 0.82),
		new THREE.MeshStandardMaterial({ color: 0xe5eeee, emissive: 0x536c70, emissiveIntensity: 0.18, roughness: 1, metalness: 0.02, transparent: true, opacity: 0.82, depthWrite: false }),
	);
	womenDoorLeaf.position.set(0, 1.2, 0.41);
	womenDoorLeaf.castShadow = true;
	womenDoorLeaf.receiveShadow = true;
	womenDoorLeaf.userData.solid = true;
	womenDoorLeaf.userData.dynamicSolid = true;
	womenDoorHinge.add(womenDoorLeaf);
	box(womenDoorHinge, [0.035, 0.055, 0.74], [0.05, 1.0, 0.41], 0x91a7a9, { castShadow: false });
	for (const z of [13.28, 14.12]) box(scene, [0.12, 2.4, 0.07], [-5.78, 1.2, z], 0x354b50);
	box(scene, [0.12, 0.09, 0.88], [-5.78, 2.445, 13.7], 0x354b50);
	const womenDoorHandle = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), material(0xc2a25c, 0.38, 0.7));
	womenDoorHandle.position.set(0.08, 1.05, 0.7);
	womenDoorHinge.add(womenDoorHandle);
	const pictogramCanvas = document.createElement('canvas');
	pictogramCanvas.width = 256;
	pictogramCanvas.height = 256;
	const pictogramContext = pictogramCanvas.getContext('2d');
	pictogramContext.fillStyle = '#1769aa';
	pictogramContext.fillRect(0, 0, 256, 256);
	pictogramContext.strokeStyle = '#ffffff';
	pictogramContext.lineWidth = 12;
	pictogramContext.strokeRect(8, 8, 240, 240);
	pictogramContext.fillStyle = '#ffffff';
	pictogramContext.beginPath();
	pictogramContext.arc(128, 48, 22, 0, Math.PI * 2);
	pictogramContext.fill();
	pictogramContext.lineWidth = 17;
	pictogramContext.lineCap = 'round';
	pictogramContext.beginPath();
	pictogramContext.moveTo(128, 76);
	pictogramContext.lineTo(128, 132);
	pictogramContext.moveTo(128, 91);
	pictogramContext.lineTo(91, 119);
	pictogramContext.moveTo(128, 91);
	pictogramContext.lineTo(165, 119);
	pictogramContext.stroke();
	pictogramContext.beginPath();
	pictogramContext.moveTo(105, 127);
	pictogramContext.lineTo(151, 127);
	pictogramContext.lineTo(175, 190);
	pictogramContext.lineTo(81, 190);
	pictogramContext.closePath();
	pictogramContext.fill();
	pictogramContext.beginPath();
	pictogramContext.moveTo(105, 190);
	pictogramContext.lineTo(101, 220);
	pictogramContext.moveTo(151, 190);
	pictogramContext.lineTo(155, 220);
	pictogramContext.stroke();
	const pictogramTexture = new THREE.CanvasTexture(pictogramCanvas);
	pictogramTexture.colorSpace = THREE.SRGBColorSpace;
	const womenPictogram = new THREE.Mesh(
		new THREE.PlaneGeometry(0.2, 0.2),
		new THREE.MeshStandardMaterial({ map: pictogramTexture, roughness: 0.75, side: THREE.DoubleSide }),
	);
	womenPictogram.rotation.y = Math.PI / 2;
	womenPictogram.position.set(0.041, 1.65, 0.41);
	womenDoorHinge.add(womenPictogram);
	scene.add(womenDoorHinge);
	const womenDoor = { hinge: womenDoorHinge, leaf: womenDoorLeaf, axis: 'x', positiveOpenAngle: -Math.PI / 2, negativeOpenAngle: Math.PI / 2, openSide: 0, x: -5.86, z: 13.7 };

	// Dos lavabos y espejos frente a la puerta.
	for (const z of [13.35, 11.95]) {
		box(scene, [0.48, 0.16, 0.62], [-9.22, 0.82, z], 0xd9dedb, { solid: true });
		box(scene, [0.1, 0.65, 0.48], [-9.42, 0.43, z], 0x9ba5a2, { solid: true });
		const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.07, 16), material(0xf0f1ed, 0.28));
		basin.rotation.z = Math.PI / 2;
		basin.position.set(-9.0, 0.91, z);
		basin.userData.solid = true;
		scene.add(basin);
		box(scene, [0.045, 0.8, 0.5], [-9.62, 1.72, z], 0xa7c3c8, { metalness: 0.35, roughness: 0.2 });
		box(scene, [0.12, 0.22, 0.12], [-9.15, 1.12, z], 0x82918f, { metalness: 0.65, solid: true });
	}

	// Cubículos del baño de mujeres con puertas independientes.

	// Vestuario a la derecha de los cubículos, con puerta identificada y lockers.
	box(scene, [0.12, 2.5, 2.35], [-7.34, 1.25, 6.525], 0x929995, { solid: true });
	// El frente de esta sección se integra con los dos nuevos cubículos.
	// Dos cubículos contiguos a los lavabos, perpendiculares a la pared externa.
	const cubicleStartZ = 8.85;
	const cubicleMiddleZ = 9.9;
	const cubicleEndZ = 10.95;
	const cubicleCenterX = -8.49;
	const cubicleLengthX = 2.34;
	for (const z of [cubicleStartZ, cubicleMiddleZ, cubicleEndZ]) {
		box(scene, [cubicleLengthX, 2.1, 0.08], [cubicleCenterX, 1.05, z], 0xd4d7d2, { solid: true });
	}
	// Marcos frontales y puertas independientes que se abren al acercarse.
	for (const z of [cubicleStartZ, cubicleMiddleZ, cubicleEndZ]) {
		box(scene, [0.12, 2.1, 0.08], [-7.34, 1.05, z], 0x929995, { solid: true });
	}
	box(scene, [0.12, 0.12, cubicleEndZ - cubicleStartZ], [-7.34, 2.16, (cubicleStartZ + cubicleEndZ) / 2], 0x929995);
	const womenCubicleDoors = [];
	for (const z of [9.375, 10.425]) {
		const hinge = new THREE.Group();
		hinge.position.set(-7.34, 0, z - 0.45);
		const leaf = box(hinge, [0.065, 2.02, 0.9], [0, 1.01, 0.45], 0x896c50, { metalness: 0.04 });
		leaf.userData.dynamicSolid = true;
		box(hinge, [0.045, 0.15, 0.045], [-0.045, 1.0, 0.78], 0xc2a25c, { metalness: 0.38, castShadow: false });
		scene.add(hinge);
		womenCubicleDoors.push({ hinge, leaf, axis: 'x', positiveOpenAngle: Math.PI / 2, negativeOpenAngle: -Math.PI / 2, openSide: 0, x: -7.34, z, openDistance: 0.95, closeDistance: 1.5 });
	}
	for (const z of [9.375, 10.425]) {
		addToilet(scene, -9.08, z);
		const paperHolder = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.12, 16), material(0xf8f7f0, 0.62));
		paperHolder.rotation.x = Math.PI / 2;
		paperHolder.position.set(-8.35, 0.92, z - 0.39);
		paperHolder.userData.solid = true;
		scene.add(paperHolder);
		box(scene, [0.08, 0.055, 0.16], [-8.35, 0.92, z - 0.45], 0x8d9997, { metalness: 0.5 });
	}
	const lockerDoor = box(scene, [0.07, 2.05, 0.88], [-7.34, 1.025, 8.225], 0x78908c);
	textPanel(scene, 'VESTUARIO DAMAS', [-7.5, 2.25, 8.225], 2.0, 0.48).rotation.y = Math.PI / 2;
	for (const z of [6.1, 6.9, 7.7]) {
		box(scene, [0.48, 1.8, 0.68], [-6.35, 0.9, z], 0x71827f, { solid: true });
		box(scene, [0.035, 1.45, 0.025], [-6.09, 0.9, z], 0xb5bfba, { metalness: 0.45 });
	}
	// Cielorrasos de material: placas acústicas en oficina y paneles lavables en vestuarios.
	const officeCeiling = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.12, 9.5), material(0xe8e4d8, 0.94));
	officeCeiling.position.set(-5, 3.18, 20);
	officeCeiling.receiveShadow = true;
	scene.add(officeCeiling);
	const lockerCeiling = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.12, 9.5), material(0xe1e5df, 0.94));
	lockerCeiling.position.set(-5, 3.18, 10);
	lockerCeiling.receiveShadow = true;
	scene.add(lockerCeiling);
	for (const x of [-8, -5.1, -2.2]) for (const z of [17.1, 21.7]) {
		addCeilingFixture(scene, x, z, { color: 0xffe7b5, emissive: 0xffca70, intensity: 5.5 });
	}
	for (const x of [-7.3, -2.7]) for (const z of [7.8, 12.2]) {
		addCeilingFixture(scene, x, z, { color: 0xfff8e6, emissive: 0xffedbe, intensity: 4.2 });
	}

	// Dos balancines con chapas de muestra en el sector 3.
	addPress(scene, -6.5, 0, 0);
	addPress(scene, -3.6, 0, 1);
	const drillStation = { x: -8.5, z: 1.2, y: 0.7 };
	addDrillPressTable(scene, drillStation.x, drillStation.z);
	addDrillPressTable(scene, drillStation.x, drillStation.z + 0.85, false);
	addDrillPressTable(scene, drillStation.x, drillStation.z - 0.85, false);
	const drillAudio = addDrillPressAudio(scene, audioListener, drillStation.x, drillStation.z);
	// Cinco perforadoras/soldadoras distribuidas en el sector 4.
	for (let i = 0; i < 5; i++) addDrill(scene, -8.2 + i * 1.58, -10, i);
	const weldingStation = addWelderAndWorkpiece(scene);
	// Producción auxiliar y racks en el fondo.
	for (let i = 0; i < 4; i++) {
		box(scene, [0.12, 3.3, 3.7], [-8.8 + i * 2.35, 1.65, -20.8], 0x46585c, { metalness: 0.32, solid: true });
		for (let level = 0; level < 3; level++) box(scene, [1.9, 0.11, 3.4], [-7.75 + i * 2.35, 0.65 + level * 0.92, -20.8], 0x788b8b, { metalness: 0.27, solid: true });
	}
	// Shelving for sectors 8, 9 and 10, aligned in one row against the right wall.
	for (const z of [0, 10, 20]) addWallStorageRack(scene, z);
	// Zorra manual ubicada en el pasillo del sector 9, junto a la estantería.
	addManualPalletTruck(scene, 6.65, 10.1);
	// Autoelevador a gas estacionado en el sector 10, orientado hacia el portón de carga.
	const forklift = addGasPoweredForklift(scene, 5.25, 16.45);
	textPanel(scene, 'DEPÓSITO · CARGA Y DESCARGA', [vehicleGateCenter, 6.15, 24.78], 4.8, 0.72);
	for (let i = 0; i < 4; i++) box(scene, [0.72, 0.22, 0.72], [7.1 + (i % 2) * 1.2, 0.13, 17.7 + Math.floor(i / 2) * 1.2], 0x8b6541, { solid: true });

	const characters = [
		weldingStation.welder,
		addDrillPressOperator(scene, [-7.6, 0, 1.2], drillStation),
		addCharacter(scene, { name: 'Lucía', role: 'Recepción', color: 0x527f83, position: [-6.15, 0, 21.3], dialogue: 'Hola, bienvenida/o. Desde aquí podés pasar a las oficinas. El acceso a baños y vestuarios está detrás de recepción.' }),
		addImportedOperator(scene, { name: 'Daniel', role: 'Personal administrativo', position: [-1.52, 0, 18.55], dialogue: 'Estoy revisando la documentación y coordinando la operación diaria desde la oficina.', patrol: false, modelFile: 'daniel.glb' }),
		addImportedOperator(scene, { name: 'Carlos', role: 'Operario de mantenimiento', position: [-7.5, 0, -12.1], dialogue: 'Acá están las cinco máquinas de perforado y soldadura. Antes de trabajar, reviso que las guardas estén colocadas.', patrol: false, modelFile: 'Carlos.glb' }),
		addImportedOperator(scene, { name: 'Franco', role: 'Encargado de depósito', position: [7.6, 0, 15.8], dialogue: 'Voy a subir al autoelevador, llevarlo cinco metros hacia el frente y volver a estacionarlo en su lugar.', patrol: false, modelFile: 'Franco.glb', forklift }),
		addImportedOperator(scene, { name: 'Operario', role: 'Operario de producción', position: [2.8, 0, -18], dialogue: 'Estoy recorriendo el sector 6 para verificar que la circulación y las áreas de trabajo se mantengan despejadas.', patrol: true }),
	];
	scene.updateMatrixWorld(true);
	const solidColliders = [];
	scene.traverse((object) => {
		if (!object.isMesh || (!object.userData.solid && !object.userData.dynamicSolid)) return;
		if (object.userData.dynamicSolid) {
			solidColliders.push({ object });
			return;
		}
		const bounds = new THREE.Box3().setFromObject(object);
		solidColliders.push({ minX: bounds.min.x, maxX: bounds.max.x, minZ: bounds.min.z, maxZ: bounds.max.z });
	});
	return { floor, characters, solidColliders, officeDoor, workshopDoor, womenDoor, womenCubicleDoors, weldingEffect: weldingStation.weldingEffect, entranceBellEffect, officeAudio, drillAudio };
}

export function createVisitor(scene) {
	const visitor = new THREE.Group();
	visitor.name = 'visitor';
	visitor.position.set(0, 0, 27.5);
	const bodyRoot = new THREE.Group();
	bodyRoot.scale.setScalar(PROCEDURAL_CHARACTER_SCALE);
	visitor.add(bodyRoot);
	visitor.userData.bodyRoot = bodyRoot;
	visitor.userData.bodyParts = addAnthropomorphicBody(bodyRoot, {
		skinColor: 0xc99370,
		clothesColor: 0x356d8a,
		pantsColor: 0x38464c,
		badgeColor: 0xe6c773,
	});
	scene.add(visitor);
	return visitor;
}

export async function setVisitorIdentity(visitor, identity) {
	const bodyRoot = visitor.userData.bodyRoot;
	visitor.userData.animationMixer?.stopAllAction();
	visitor.userData.animationMixer = null;
	visitor.userData.animationActions = null;
	visitor.userData.currentAnimationAction = null;
	for (const child of [...bodyRoot.children]) {
		if (child !== visitor.userData.externalModel) {
			child.traverse((part) => {
				part.geometry?.dispose();
				if (Array.isArray(part.material)) part.material.forEach((entry) => entry.dispose());
				else part.material?.dispose();
			});
		}
		bodyRoot.remove(child);
	}
	visitor.userData.externalModel = null;
	const feminineAppearance = identity === 'Mujer';
	const assetLoader = feminineAppearance
		? loadFemaleVisitorAsset
		: (identity === 'Hombre' ? loadMaleVisitorAsset : null);
	if (assetLoader) {
		try {
			const gltf = await assetLoader();
			const model = gltf.scene;
			model.updateMatrixWorld(true);
			const bounds = new THREE.Box3().setFromObject(model);
			const dimensions = bounds.getSize(new THREE.Vector3());
			if (dimensions.y <= 0) throw new Error('El modelo no tiene una altura válida.');
			// bodyRoot also scales procedural avatars, so compensate to keep the
			// imported visitor at the same final height.
			model.scale.setScalar(STANDARD_CHARACTER_HEIGHT / (dimensions.y * bodyRoot.scale.y));
			model.updateMatrixWorld(true);
			bounds.setFromObject(model);
			const center = bounds.getCenter(new THREE.Vector3());
			model.position.x -= center.x;
			model.position.y -= bounds.min.y;
			model.position.z -= center.z;
			model.traverse((part) => {
				if (part.isMesh) {
					part.castShadow = true;
					part.receiveShadow = true;
				}
			});
			bodyRoot.add(model);
			visitor.userData.externalModel = model;
			const mixer = new THREE.AnimationMixer(model);
			const idleClip = gltf.animations.find((clip) => /idle/i.test(clip.name));
			const walkingClip = gltf.animations.find((clip) => /walk/i.test(clip.name))
				?? gltf.animations.find((clip) => /running/i.test(clip.name));
			const animationActions = {
				idle: idleClip ? mixer.clipAction(idleClip) : null,
				walking: walkingClip ? mixer.clipAction(walkingClip) : null,
			};
			for (const action of Object.values(animationActions)) action?.setLoop(THREE.LoopRepeat, Infinity);
			animationActions.idle?.play();
			visitor.userData.animationMixer = mixer;
			visitor.userData.animationActions = animationActions;
			visitor.userData.currentAnimationAction = animationActions.idle;
			visitor.userData.bodyParts = { head: model.getObjectByName('Head'), legs: [], arms: [] };
			return true;
		} catch (error) {
			const assetName = feminineAppearance ? 'Mujer_1.glb' : 'Hombre_1.glb';
			console.error(`No se pudo cargar ${assetName}; se usara el avatar alternativo.`, error);
		}
	}
	visitor.userData.bodyParts = addAnthropomorphicBody(bodyRoot, {
		skinColor: 0xc99370,
		clothesColor: feminineAppearance ? 0x865b78 : 0x356d8a,
		pantsColor: 0x38464c,
		badgeColor: 0xe6c773,
		longHair: feminineAppearance,
		skirt: feminineAppearance,
	});
	return false;
}

export function animateCharacters(characters, time) {
	for (const character of characters) {
		const { patrol, baseX, baseZ, phase, legs, arms, patrolRoute } = character.userData;
		if (character.userData.animationMixer) {
			const previousTime = character.userData.animationTime ?? time;
			character.userData.animationMixer.update(Math.min(Math.max(time - previousTime, 0), 0.05));
			character.userData.animationTime = time;
		}
		animateOfficeWorker(character, time);
		animateDrillPressOperator(character, time);
		if (character.userData.forkliftCycle) {
			animateForkliftOperator(character, time);
		} else if (patrolRoute?.length > 1) {
			const routeLength = patrolRoute.slice(1).reduce((length, point, index) => {
				const previous = patrolRoute[index];
				return length + Math.hypot(point[0] - previous[0], point[1] - previous[1]);
			}, 0);
			const loopLength = routeLength * 2;
			let distance = (time * 1.1) % loopLength;
			const reverse = distance >= routeLength;
			if (reverse) distance -= routeLength;
			const points = reverse ? [...patrolRoute].reverse() : patrolRoute;
			for (let index = 1; index < points.length; index++) {
				const from = points[index - 1];
				const to = points[index];
				const segmentLength = Math.hypot(to[0] - from[0], to[1] - from[1]);
				if (distance > segmentLength && index < points.length - 1) {
					distance -= segmentLength;
					continue;
				}
				const progress = segmentLength > 0 ? THREE.MathUtils.clamp(distance / segmentLength, 0, 1) : 0;
				character.position.x = THREE.MathUtils.lerp(from[0], to[0], progress);
				character.position.z = THREE.MathUtils.lerp(from[1], to[1], progress);
				character.rotation.y = Math.atan2(to[0] - from[0], to[1] - from[1]);
				break;
			}
		} else if (patrol) {
			character.position.x = baseX + Math.sin(time * 0.32 + phase) * 2.15;
			character.position.z = baseZ + Math.sin(time * 0.2 + phase) * 1.1;
			character.rotation.y = Math.cos(time * 0.32 + phase) > 0 ? Math.PI / 2 : -Math.PI / 2;
			character.visible = Math.sin(time * 0.32 + phase) > -0.82;
			legs.forEach((leg, index) => { leg.rotation.x = Math.sin(time * 5 + index * Math.PI) * 0.3; });
			arms.forEach((arm, index) => { arm.rotation.x = Math.sin(time * 5 + index * Math.PI + Math.PI) * 0.22; });
		}
	}

	function animateForkliftOperator(character, time) {
		const cycle = character.userData.forkliftCycle;
		const vehicle = character.userData.forklift;
		const home = character.userData.forkliftHomePosition;
		if (!cycle || !vehicle || !home) return;
		const t = ((time % cycle.duration) + cycle.duration) % cycle.duration;
		const homeX = character.userData.baseX;
		const homeZ = character.userData.baseZ;
		const vehicleX = home.x;
		const vehicleZ = home.z;
		const seat = new THREE.Vector3(
			vehicleX + cycle.seatOffsetX,
			cycle.seatHeight,
			vehicleZ + cycle.seatOffsetZ,
		);
		const boardingPoint = new THREE.Vector3(vehicleX + cycle.exitOffsetX, 0, seat.z);
		const exit = boardingPoint.clone();
		let targetAction;

		if (t < 2) {
			const progress = smoothStep(0, 2, t);
			character.position.set(
				THREE.MathUtils.lerp(homeX, boardingPoint.x, progress),
				0,
				THREE.MathUtils.lerp(homeZ, boardingPoint.z, progress),
			);
			character.rotation.y = Math.atan2(boardingPoint.x - homeX, boardingPoint.z - homeZ);
			targetAction = character.userData.animationActions?.walking;
		} else if (t < 3) {
			const progress = smoothStep(2, 3, t);
			character.position.copy(boardingPoint).lerp(seat, progress);
			character.rotation.y = Math.PI;
			targetAction = character.userData.animationActions?.walking;
		} else if (t < 8) {
			const progress = (t - 3) / 5;
			vehicle.position.z = vehicleZ - 5 * progress;
			character.position.copy(seat).add(new THREE.Vector3(0, 0, -5 * progress));
			character.rotation.y = Math.PI;
			targetAction = character.userData.animationActions?.sitting;
		} else if (t < 13) {
			const progress = (t - 8) / 5;
			vehicle.position.z = vehicleZ - 5 * (1 - progress);
			character.position.copy(seat).add(new THREE.Vector3(0, 0, -5 * (1 - progress)));
			character.rotation.y = Math.PI;
			targetAction = character.userData.animationActions?.sitting;
		} else if (t < 14) {
			const progress = smoothStep(13, 14, t);
			character.position.copy(seat).lerp(exit, progress);
			character.rotation.y = Math.PI / 2;
			targetAction = character.userData.animationActions?.walking;
		} else if (t < 16) {
			const progress = smoothStep(14, 16, t);
			character.position.set(
				THREE.MathUtils.lerp(exit.x, homeX, progress),
				0,
				THREE.MathUtils.lerp(exit.z, homeZ, progress),
			);
			character.rotation.y = Math.atan2(homeX - exit.x, homeZ - exit.z);
			targetAction = character.userData.animationActions?.walking;
		} else {
			vehicle.position.copy(home);
			character.position.set(homeX, 0, homeZ);
			character.rotation.y = 0;
			targetAction = character.userData.animationActions?.idle;
		}

		if (targetAction && targetAction !== character.userData.currentAnimationAction) {
			targetAction.reset().fadeIn(0.25).play();
			character.userData.currentAnimationAction?.fadeOut(0.25);
			character.userData.currentAnimationAction = targetAction;
		}
	}
}

export function animateVisitor(visitor, time, walking, delta) {
	const mixer = visitor.userData.animationMixer;
	if (mixer) {
		const actions = visitor.userData.animationActions;
		const nextAction = (walking ? actions?.walking : actions?.idle) ?? actions?.idle ?? actions?.walking;
		if (nextAction && nextAction !== visitor.userData.currentAnimationAction) {
			nextAction.reset().fadeIn(0.2).play();
			visitor.userData.currentAnimationAction?.fadeOut(0.2);
			visitor.userData.currentAnimationAction = nextAction;
		}
		mixer.update(delta);
		return;
	}
	const bodyParts = visitor.userData.bodyParts;
	const stride = walking ? 0.5 : 0;
	bodyParts.legs.forEach((leg, index) => { leg.rotation.x = Math.sin(time * 9 + index * Math.PI) * stride; });
	bodyParts.arms.forEach((arm, index) => { arm.rotation.x = Math.sin(time * 9 + index * Math.PI + Math.PI) * stride * 0.65; });
}
