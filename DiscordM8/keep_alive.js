const http = require('http');
const express = require('express');
const app = express();
const PORT = 3000;

// Tworzy serwer, który będzie odpowiadał na żądania GET
app.get('/', (req, res) => {
    // Wymuszanie statusu 200 OK
    res.status(200).send('Bot jest aktywny!');
});

// Uruchamia serwer na standardowym porcie Replit
const server = app.listen(PORT, () => {
    console.log(`Serwer jest aktywny na porcie ${PORT}`);
});

// Zwraca serwer, aby można go było użyć w głównym pliku bota
module.exports = () => {
    server;
}
