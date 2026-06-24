const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(__dirname));

// Our server's history tracking memory array
let drawingHistory = [];

io.on('connection', (socket) => {
    console.log('A user connected!');

    // Send existing data on load
    socket.emit('history', drawingHistory);

    socket.on('draw', (data) => {
        drawingHistory.push(data);
        socket.broadcast.emit('draw', data);
    });

    // 💥 NEW: Listen for the master clear request
    socket.on('clear-board', () => {
        // Wipe the server memory history array completely empty
        drawingHistory = []; 
        
        // Broadcast the clear command to every single other connected tab
        socket.broadcast.emit('clear-board');
        console.log('Whiteboard cache cleared by a user.');
    });

    socket.on('disconnect', () => {
        console.log('A user disconnected.');
    });
});

server.listen(3000, () => {
    console.log('Server is running on http://localhost:3000');
});