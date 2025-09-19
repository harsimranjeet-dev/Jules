// Set up the scene, camera, and renderer
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
window.addEventListener('contextmenu', (event) => event.preventDefault());

// Texture loading
const textureLoader = new THREE.TextureLoader();
const grassTopTexture = textureLoader.load('https://raw.githubusercontent.com/nebulimity/MoreLikeMinecraft/main/default/default_grass.png');
const grassSideTexture = textureLoader.load('https://raw.githubusercontent.com/nebulimity/MoreLikeMinecraft/main/default/default_grass_side.png');
const dirtTexture = textureLoader.load('https://raw.githubusercontent.com/nebulimity/MoreLikeMinecraft/main/default/default_dirt.png');

grassTopTexture.magFilter = THREE.NearestFilter;
grassSideTexture.magFilter = THREE.NearestFilter;
dirtTexture.magFilter = THREE.NearestFilter;

const grassMaterial = [
    new THREE.MeshLambertMaterial({ map: grassSideTexture }), // right
    new THREE.MeshLambertMaterial({ map: grassSideTexture }), // left
    new THREE.MeshLambertMaterial({ map: grassTopTexture }),  // top
    new THREE.MeshLambertMaterial({ map: dirtTexture }),      // bottom
    new THREE.MeshLambertMaterial({ map: grassSideTexture }), // front
    new THREE.MeshLambertMaterial({ map: grassSideTexture }), // back
];

// Create the ground
const groundSize = 20;
const objects = [];
const geometry = new THREE.BoxGeometry();

for (let x = -groundSize / 2; x < groundSize / 2; x++) {
    for (let z = -groundSize / 2; z < groundSize / 2; z++) {
        const cube = new THREE.Mesh(geometry, grassMaterial);
        cube.position.set(x, -1, z);
        scene.add(cube);
        objects.push(cube);
    }
}

// Player controls
const controls = new THREE.PointerLockControls(camera, document.body);
scene.add(controls.getObject());

document.body.addEventListener('click', function () {
    controls.lock();
});

let moveForward = false;
let moveBackward = false;
let moveLeft = false;
let moveRight = false;
let canJump = false;

const velocity = new THREE.Vector3();
const direction = new THREE.Vector3();

const onKeyDown = function (event) {
    switch (event.code) {
        case 'KeyW': moveForward = true; break;
        case 'KeyA': moveLeft = true; break;
        case 'KeyS': moveBackward = true; break;
        case 'KeyD': moveRight = true; break;
        case 'Space': if (canJump === true) velocity.y += 10; canJump = false; break;
    }
};

const onKeyUp = function (event) {
    switch (event.code) {
        case 'KeyW': moveForward = false; break;
        case 'KeyA': moveLeft = false; break;
        case 'KeyS': moveBackward = false; break;
        case 'KeyD': moveRight = false; break;
    }
};

document.addEventListener('keydown', onKeyDown);
document.addEventListener('keyup', onKeyUp);

// Raycasting for block placement/removal
const raycaster = new THREE.Raycaster();
const rollOverGeo = new THREE.BoxGeometry(1.02, 1.02, 1.02);
const rollOverMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: true });
const rollOverMesh = new THREE.Mesh(rollOverGeo, rollOverMaterial);
scene.add(rollOverMesh);

window.addEventListener('mousedown', onMouseDown);

function onMouseDown(event) {
    if (!controls.isLocked) {
        return;
    }

    raycaster.setFromCamera(new THREE.Vector2(), camera);
    const intersects = raycaster.intersectObjects(objects);

    if (intersects.length > 0) {
        const intersect = intersects[0];
        if (event.button === 0) { // left click to remove
            if(intersect.object !== scene){
                scene.remove(intersect.object);
                objects.splice(objects.indexOf(intersect.object), 1);
            }
        } else if (event.button === 2) { // right click to add
            const newCube = new THREE.Mesh(geometry, grassMaterial);
            const newPos = intersect.object.position.clone().add(intersect.face.normal);
            newCube.position.copy(newPos);
            scene.add(newCube);
            objects.push(newCube);
        }
    }
}

// Add lighting
const ambientLight = new THREE.AmbientLight(0x606060);
scene.add(ambientLight);
const directionalLight = new THREE.DirectionalLight(0xffffff, 0.7);
directionalLight.position.set(1, 1, 1);
scene.add(directionalLight);

// Render the scene
let prevTime = performance.now();
function animate() {
    requestAnimationFrame(animate);

    const time = performance.now();
    const delta = (time - prevTime) / 1000;

    if (controls.isLocked === true) {
        velocity.x -= velocity.x * 10.0 * delta;
        velocity.z -= velocity.z * 10.0 * delta;
        velocity.y -= 9.8 * 5.0 * delta; // gravity

        direction.z = Number(moveForward) - Number(moveBackward);
        direction.x = Number(moveRight) - Number(moveLeft);
        direction.normalize();

        if (moveForward || moveBackward) velocity.z -= direction.z * 200.0 * delta;
        if (moveLeft || moveRight) velocity.x -= direction.x * 200.0 * delta;

        controls.moveRight(-velocity.x * delta);
        controls.moveForward(-velocity.z * delta);
        controls.getObject().position.y += (velocity.y * delta);

        if (controls.getObject().position.y < 1) {
            velocity.y = 0;
            controls.getObject().position.y = 1;
            canJump = true;
        }
    }

    // Update raycaster and roll-over mesh
    if(controls.isLocked){
        raycaster.setFromCamera(new THREE.Vector2(), camera);
        const intersects = raycaster.intersectObjects(objects);

        if (intersects.length > 0) {
            const intersect = intersects[0];
            rollOverMesh.position.copy(intersect.object.position);
            rollOverMesh.visible = true;
        } else {
            rollOverMesh.visible = false;
        }
    } else {
        rollOverMesh.visible = false;
    }

    prevTime = time;
    renderer.render(scene, camera);
}
animate();

// Handle window resizing
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
