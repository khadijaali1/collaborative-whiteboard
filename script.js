const socket = io();

const canvas = document.getElementById('whiteboard');
const canvasWrapper = document.getElementById('canvas-wrapper');
const eraserCursor = document.getElementById('eraser-cursor');
const eraserToolBtn = document.getElementById('eraser-tool-btn');
const ctx = canvas.getContext('2d');

canvas.width = canvasWrapper.clientWidth;
canvas.height = canvasWrapper.clientHeight;

let isDrawing = false;
let lastX = 0;
let lastY = 0;

// State Tracking Variables
let currentColor = '#2c3e50'; 
let currentSize = 4;
let isEraserMode = false; // 🧼 Track tool mode independently of selected brush color

ctx.lineCap = 'round';

// --- SECTION 1: INTERFACE MANAGEMENT ---

// Color Button Event Handlers
const colorBtns = document.querySelectorAll('.color-btn');
colorBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        // Jump out of Eraser Mode when a color circle is selected
        isEraserMode = false;
        eraserToolBtn.classList.remove('active');

        // Manage active color states
        const activeColor = document.querySelector('.color-btn.active');
        if (activeColor) activeColor.classList.remove('active');
        e.target.classList.add('active');
        
        currentColor = e.target.dataset.color;
        
        updateEraserUI();
    });
});

// 🧼 Dedicated Eraser Button Click Listener
eraserToolBtn.addEventListener('click', () => {
    isEraserMode = true;
    eraserToolBtn.classList.add('active');

    // Turn off active visual markers on the color choices palette
    const activeColor = document.querySelector('.color-btn.active');
    if (activeColor) activeColor.classList.remove('active');

    updateEraserUI();
});

// Size Button Event Handlers
const sizeBtns = document.querySelectorAll('.size-btn');
sizeBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        const targetBtn = e.target.closest('.size-btn');
        document.querySelector('.size-btn.active').classList.remove('active');
        targetBtn.classList.add('active');
        currentSize = parseInt(targetBtn.dataset.size, 10);
        
        updateEraserUI();
    });
});

const clearBtn = document.getElementById('clear-board-btn');
clearBtn.addEventListener('click', () => {
    clearLocalCanvas();
    socket.emit('clear-board');
});

function clearLocalCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

// Controls cursor overlay visual appearances
function updateEraserUI() {
    if (isEraserMode) {
        canvas.classList.add('eraser-active');
        eraserCursor.style.display = 'block';
        eraserCursor.style.width = `${currentSize}px`;
        eraserCursor.style.height = `${currentSize}px`;
    } else {
        canvas.classList.remove('eraser-active');
        eraserCursor.style.display = 'none';
    }
}


// --- SECTION 2: COORDINATE OFFSET MATHEMATICS & FLOATING CURSOR ---
function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
    };
}

window.addEventListener('mousemove', (e) => {
    if (isEraserMode) {
        eraserCursor.style.left = `${e.clientX}px`;
        eraserCursor.style.top = `${e.clientY}px`;
    }
});


// --- SECTION 3: DRAWING HANDLING ---
function startDrawing(e) {
    isDrawing = true;
    const coords = getCanvasCoords(e);
    [lastX, lastY] = [coords.x, coords.y];
}

function draw(e) {
    if (!isDrawing) return;

    const coords = getCanvasCoords(e);
    const currentX = coords.x;
    const currentY = coords.y;

    // Determine color payload: draw white if eraser is selected, otherwise use regular active color
    const activeStrokeColor = isEraserMode ? '#ffffff' : currentColor;

    drawLine(lastX, lastY, currentX, currentY, activeStrokeColor, currentSize);

    socket.emit('draw', {
        x0: lastX,
        y0: lastY,
        x1: currentX,
        y1: currentY,
        color: activeStrokeColor,
        size: currentSize
    });

    [lastX, lastY] = [currentX, currentY];
}

function stopDrawing() {
    isDrawing = false;
}

function drawLine(x0, y0, x1, y1, color, size) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = color || '#2c3e50';
    ctx.lineWidth = size || 4;
    ctx.stroke();
    ctx.closePath();
}

canvas.addEventListener('mousedown', startDrawing);
canvas.addEventListener('mousemove', draw);
canvas.addEventListener('mouseup', stopDrawing);
canvas.addEventListener('mouseout', stopDrawing);


// --- SECTION 4: NETWORKING ARCHITECTURE ---
socket.on('draw', (data) => {
    drawLine(data.x0, data.y0, data.x1, data.y1, data.color, data.size);
});

socket.on('history', (history) => {
    history.forEach((data) => {
        drawLine(data.x0, data.y0, data.x1, data.y1, data.color, data.size);
    });
});

socket.on('clear-board', () => {
    clearLocalCanvas();
});