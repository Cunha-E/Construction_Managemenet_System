const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { db } = require('./database.js');
const { setupAuthRoutes } = require('./routes/auth.js');
const { setupProductRoutes } = require('./routes/products.js');
const { setupWithdrawalRoutes } = require('./routes/withdrawals.js');
const { setupDepositRoutes } = require('./routes/deposits.js');

// Load environment variables from .env file
dotenv.config();

// Start Express server
const expressApp = express();
const PORT = process.env.PORT || 8800;

// Middleware for Express
expressApp.use(express.json());
expressApp.use(cors());

// Set up routes
setupAuthRoutes(expressApp);  // Authentication routes
setupProductRoutes(expressApp);  // Product routes
setupWithdrawalRoutes(expressApp);  // Withdrawal routes
setupDepositRoutes(expressApp);  // Deposit routes

expressApp.get("/", (req, res) => res.json("Backend is running!"));

// Run Express server in a separate process
expressApp.listen(PORT, () => {
  console.log(`Backend is running on http://localhost:${PORT}`);
});

// Electron window creation
function createWindow() {
  const win = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  // Load React frontend (after build)
  const indexPath = path.join(__dirname, 'client', 'build', 'index.html');
  console.log("Loading:", indexPath); // 👈 Add this for debugging

  win.loadFile(indexPath).catch(err => {
    console.error("Failed to load index.html:", err);
  });
}

// When Electron is ready, create the window
app.whenReady().then(createWindow);

// Quit when all windows are closed (except macOS)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Handle app activation for macOS (when re-opening)
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Optional: Example of communication between main process and renderer process (via IPC)
ipcMain.handle('get-backend-status', async () => {
  try {
    // Example: Check backend status or perform other actions
    return "Backend is running!";
  } catch (error) {
    console.error('Error getting backend status:', error);
    return 'Error';
  }
});