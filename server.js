const express = require('express');
const path = require('path');

const app = express();
const PORT = 8080;

// Serve static files from current directory
app.use(express.static(path.join(__dirname)));

// Route for the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Start the server
app.listen(PORT, () => {
    console.log(`HTTP Server running at:`);
    console.log(`- Local: http://localhost:${PORT}`);
    console.log(`- Network: http://YOUR_LOCAL_IP:${PORT}`);
    console.log('');
    console.log('For Quest testing, use the HTTPS server with: npm run https');
});

module.exports = app;