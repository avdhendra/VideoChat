"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path_1 = __importDefault(require("path"));
const isDev = !electron_1.app.isPackaged;
const DEV_ORIGIN = "http://localhost:3000";
function isAllowedOrigin(value) {
    return value.startsWith(DEV_ORIGIN) || value.startsWith("file://");
}
function configureMediaAccess() {
    const defaultSession = electron_1.session.defaultSession;
    defaultSession.setPermissionCheckHandler((_webContents, permission, requestingOrigin) => {
        if (!isAllowedOrigin(requestingOrigin)) {
            return false;
        }
        return permission === "media";
    });
    defaultSession.setPermissionRequestHandler((_webContents, permission, callback, details) => {
        const requestingUrl = details.requestingUrl ?? "";
        if (!isAllowedOrigin(requestingUrl)) {
            callback(false);
            return;
        }
        const allowed = permission === "media" ||
            permission === "display-capture" ||
            permission === "speaker-selection";
        callback(allowed);
    });
    defaultSession.setDisplayMediaRequestHandler(async (request, callback) => {
        try {
            if (!isAllowedOrigin(request.securityOrigin)) {
                callback({});
                return;
            }
            const sources = await electron_1.desktopCapturer.getSources({
                thumbnailSize: { height: 0, width: 0 },
                types: ["screen"],
            });
            const fullScreenSource = sources.find((source) => source.id.startsWith("screen:"));
            const selectedSource = fullScreenSource ?? sources[0];
            if (!selectedSource) {
                callback({});
                return;
            }
            const grantedStreams = {
                video: selectedSource,
            };
            // Provide loopback only if it was requested and the platform supports it.
            if (request.audioRequested && process.platform === "win32") {
                grantedStreams.audio = "loopbackWithMute";
            }
            callback(grantedStreams);
        }
        catch (error) {
            console.error("[electron] Screen share source selection failed:", error);
            callback({});
        }
    }, { useSystemPicker: false });
}
function createWindow() {
    const win = new electron_1.BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            contextIsolation: true,
            nodeIntegration: false
        }
    });
    if (isDev) {
        win.loadURL("http://localhost:3000");
    }
    else {
        win.loadFile(path_1.default.join(__dirname, "../out/index.html"));
    }
}
electron_1.app.whenReady().then(() => {
    configureMediaAccess();
    createWindow();
});
electron_1.app.on("window-all-closed", () => {
    if (process.platform !== "darwin")
        electron_1.app.quit();
});
electron_1.app.on("activate", () => {
    if (electron_1.BrowserWindow.getAllWindows().length === 0)
        createWindow();
});
