import { app, BrowserWindow, desktopCapturer, session } from "electron";
import path from "path";

const isDev = !app.isPackaged;
const DEV_ORIGIN = "http://localhost:3000";

function isAllowedOrigin(value: string): boolean {
  return value.startsWith(DEV_ORIGIN) || value.startsWith("file://");
}

function configureMediaAccess(): void {
  const defaultSession = session.defaultSession;

  defaultSession.setPermissionCheckHandler((_webContents, permission, requestingOrigin) => {
    if (!isAllowedOrigin(requestingOrigin)) {
      return false;
    }

    return permission === "media";
  });

  defaultSession.setPermissionRequestHandler(
    (_webContents, permission, callback, details) => {
      const requestingUrl = details.requestingUrl ?? "";
      if (!isAllowedOrigin(requestingUrl)) {
        callback(false);
        return;
      }

      const allowed =
        permission === "media" ||
        permission === "display-capture" ||
        permission === "speaker-selection";
      callback(allowed);
    },
  );

  defaultSession.setDisplayMediaRequestHandler(
    async (request, callback) => {
      try {
        if (!isAllowedOrigin(request.securityOrigin)) {
          callback({});
          return;
        }

        const sources = await desktopCapturer.getSources({
          thumbnailSize: { height: 0, width: 0 },
          types: ["screen", "window"],
        });

        const primarySource = sources[0];
        if (!primarySource) {
          callback({});
          return;
        }

        callback({
          audio: request.audioRequested ? "loopback" : undefined,
          video: primarySource,
        });
      } catch (error) {
        console.error("[electron] Screen share source selection failed:", error);
        callback({});
      }
    },
    { useSystemPicker: true },
  );
}

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (isDev) {
    win.loadURL("http://localhost:3000");
  } else {
    win.loadFile(path.join(__dirname, "../out/index.html"));
  }
}

app.whenReady().then(() => {
  configureMediaAccess();
  createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
