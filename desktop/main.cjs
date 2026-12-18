const { app, BrowserWindow, clipboard, dialog, ipcMain, net, Notification, protocol, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const origin = 'gymbro-app://local';
const staticRoot = path.join(__dirname, 'dist');
const smokeTest = process.argv.includes('--smoke-test');
if (smokeTest) app.setPath('sessionData', path.join(app.getPath('temp'), `gymbro-smoke-${process.pid}`));
let mainWindow;
let initialLink = process.argv.find(argument => argument.startsWith('gymbro://')) ?? null;

protocol.registerSchemesAsPrivileged([{ scheme: 'gymbro-app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }]);

function deliverLink(args) {
  const link = args.find(argument => argument.startsWith('gymbro://'));
  if (!link) return;
  initialLink = link;
  if (mainWindow && !mainWindow.webContents.isLoading()) mainWindow.webContents.send('gymbro:link', link);
}

function registerHandlers() {
  ipcMain.handle('gymbro:alert', async (event, title, message, buttons) => {
    const labels = buttons.map(String).slice(0, 3);
    const cancelId = labels.findIndex(label => label.toLowerCase() === 'cancel');
    const result = await dialog.showMessageBox(BrowserWindow.fromWebContents(event.sender), {
      title: String(title), message: String(title), detail: String(message), buttons: labels,
      cancelId: cancelId >= 0 ? cancelId : labels.length - 1,
      defaultId: cancelId >= 0 ? cancelId : 0,
    });
    return result.response;
  });
  ipcMain.handle('gymbro:copy', (_event, value) => clipboard.writeText(String(value)));
  ipcMain.handle('gymbro:notify', (_event, title, body) => {
    if (Notification.isSupported()) new Notification({ title: String(title), body: String(body) }).show();
  });
  ipcMain.handle('gymbro:initial-link', () => initialLink);
  ipcMain.handle('gymbro:open-url', (_event, url) => {
    if (!/^https?:\/\//i.test(url)) throw new Error('Unsupported URL');
    return shell.openExternal(url);
  });
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1000, height: 850, minWidth: 480, minHeight: 620, show: !smokeTest,
    backgroundColor: '#0c0c1a', title: 'GymBro Schedule', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  if (smokeTest) {
    mainWindow.webContents.on('console-message', (event, _level, message) => console.log('[renderer]', event.message ?? message));
    mainWindow.webContents.on('did-fail-load', (_event, code, description) => console.error('Load failed:', code, description));
  }
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(`${origin}/`)) event.preventDefault();
  });
  mainWindow.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    if (smokeTest) app.exit(1);
    else dialog.showErrorBox('GymBro Schedule', `The application stopped unexpectedly (${details.reason}). Please reopen it.`);
  });
  await mainWindow.loadURL(`${origin}/index.html`);
  if (smokeTest) {
    try {
      const result = await mainWindow.webContents.executeJavaScript(`(async () => {
        const waitFor = text => new Promise((resolve, reject) => {
          const deadline = Date.now() + 20000;
          const check = () => {
            if (document.body.innerText.includes(text)) resolve();
            else if (Date.now() > deadline) reject(new Error('Missing screen: ' + text));
            else setTimeout(check, 250);
          };
          check();
        });
        const clickText = text => {
          const element = [...document.querySelectorAll('div, span')].find(node => node.children.length === 0 && node.textContent === text);
          if (!element) throw new Error('Missing control: ' + text);
          element.click();
        };
        await waitFor('Welcome Back');
        if (document.querySelectorAll('input').length < 2) throw new Error('Missing sign-in inputs');
        clickText('Sign Up');
        await waitFor('Create Account');
        if (document.querySelectorAll('input').length < 4) throw new Error('Missing sign-up inputs');
        clickText('Sign In');
        await waitFor('Welcome Back');
        return 'Sign-in and sign-up screens rendered and navigation passed';
      })()`);
      console.log(result);
      app.exit(0);
    } catch (error) {
      console.error(error);
      app.exit(1);
    }
  }
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (_event, args) => {
    deliverLink(args);
    if (mainWindow) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.focus(); }
  });
  app.whenReady().then(async () => {
    if (app.isPackaged && !smokeTest) app.setAsDefaultProtocolClient('gymbro');
    protocol.handle('gymbro-app', request => {
      const url = new URL(request.url);
      const target = path.resolve(staticRoot, `.${decodeURIComponent(url.pathname)}`);
      if (url.hostname !== 'local' || !target.startsWith(`${staticRoot}${path.sep}`)) return new Response('Not found', { status: 404 });
      return net.fetch(pathToFileURL(target).href);
    });
    registerHandlers();
    await createWindow();
  }).catch(error => { console.error(error); app.exit(1); });
  app.on('window-all-closed', () => app.quit());
}
