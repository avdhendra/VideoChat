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
          types: ["screen"],
        });

        const fullScreenSource = sources.find((source) => source.id.startsWith("screen:"));
        const selectedSource = fullScreenSource ?? sources[0];

        if (!selectedSource) {
          callback({});
          return;
        }

        const grantedStreams: Parameters<typeof callback>[0] = {
          video: selectedSource,
        };

        // Provide loopback only if it was requested and the platform supports it.
        if (request.audioRequested && process.platform === "win32") {
          grantedStreams.audio = "loopbackWithMute";
        }

        callback(grantedStreams);
      } catch (error) {
        console.error("[electron] Screen share source selection failed:", error);
        callback({});
      }
    },
    { useSystemPicker: false },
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
