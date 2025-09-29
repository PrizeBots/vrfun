const express = require('express');
const https = require('https');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 8443;

// Serve static files from current directory
app.use(express.static(path.join(__dirname)));

// Route for the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Create self-signed certificate for development
// Note: You'll need to create these files or accept the browser warning
const options = {
    key: fs.existsSync('server.key') ? fs.readFileSync('server.key') : undefined,
    cert: fs.existsSync('server.cert') ? fs.readFileSync('server.cert') : undefined
};

function getLocalIP() {
    const { networkInterfaces } = require('os');
    const nets = networkInterfaces();

    for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
            if (net.family === 'IPv4' && !net.internal) {
                return net.address;
            }
        }
    }
    return 'localhost';
}

// If no certificates exist, create a simple HTTP server that redirects to certificate instructions
if (!options.key || !options.cert) {
    console.log('HTTPS certificates not found. Creating HTTP server with instructions...');

    app.get('/cert-instructions', (req, res) => {
        res.send(`
            <h1>HTTPS Certificates Required</h1>
            <p>To test on Meta Quest, you need HTTPS certificates. Run these commands:</p>
            <pre>
# Generate self-signed certificate (for development only)
openssl req -x509 -newkey rsa:4096 -keyout server.key -out server.cert -days 365 -nodes -subj "/CN=localhost"
            </pre>
            <p>Then restart the server with: npm run https</p>
            <p>On Quest browser, you'll need to accept the security warning for the self-signed certificate.</p>
        `);
    });

    app.listen(3001, () => {
        console.log('Certificate setup instructions available at: http://localhost:3001/cert-instructions');
    });
} else {
    // Start HTTPS server
    https.createServer(options, app).listen(PORT, () => {
        const localIP = getLocalIP();
        console.log(`HTTPS Server running at:`);
        console.log(`- Local: https://localhost:${PORT}`);
        console.log(`- Network: https://${localIP}:${PORT}`);
        console.log('');
        console.log('For Meta Quest:');
        console.log(`1. Connect Quest to same WiFi network`);
        console.log(`2. Open Quest browser`);
        console.log(`3. Navigate to: https://${localIP}:${PORT}`);
        console.log(`4. Accept the security certificate warning`);
        console.log(`5. Enter VR mode to test WebXR`);
    });
}

module.exports = app;