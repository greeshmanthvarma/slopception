const vscode = require('vscode');
const { getWebviewContent } = require('./webview');

class SlopceptionPanel {
  static currentPanel = undefined;
  static viewType = 'slopception';

  static createOrShow(context, trackerService) {
    const column = vscode.ViewColumn.Beside;

    if (SlopceptionPanel.currentPanel) {
      SlopceptionPanel.currentPanel._panel.reveal(column);
      return;
    }

    const panel = vscode.window.createWebviewPanel(
      SlopceptionPanel.viewType,
      'Slopception',
      column,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
      }
    );

    SlopceptionPanel.currentPanel = new SlopceptionPanel(panel, context, trackerService);
  }

  constructor(panel, context, trackerService) {
    this._panel = panel;
    this._context = context;
    this._trackerService = trackerService;
    this._trackerListener = null;
    this._update();

    this._panel.onDidDispose(() => this.dispose(), null, []);

    this._panel.webview.onDidReceiveMessage(message => {
      if (!message || typeof message !== 'object') {
        return;
      }

      if (message.command === 'openExternal') {
        const platform = message.platform === 'tiktok' || message.platform === 'youtube'
          ? message.platform
          : 'instagram';
        const urls = {
          instagram: 'https://www.instagram.com',
          tiktok: 'https://www.tiktok.com',
          youtube: 'https://www.youtube.com/shorts',
        };
        vscode.env.openExternal(vscode.Uri.parse(urls[platform]));
      }

      if (message.command === 'setTask') {
        this._trackerService.setTask(message.task || '');
      }

      if (message.command === 'resetStats') {
        this._trackerService.resetStats();
      }

      if (message.command === 'requestSnapshot') {
        this._postSnapshot();
      }
    });

    this._trackerListener = snapshot => {
      this._panel.webview.postMessage({
        command: 'trackerUpdate',
        snapshot,
      });
    };
    this._trackerService.on('update', this._trackerListener);
  }

  dispose() {
    if (this._trackerListener) {
      this._trackerService.off('update', this._trackerListener);
      this._trackerListener = null;
    }
    SlopceptionPanel.currentPanel = undefined;
  }

  _update() {
    this._panel.webview.html = getWebviewContent(this._trackerService.getSnapshot());
  }

  _postSnapshot() {
    this._panel.webview.postMessage({
      command: 'trackerUpdate',
      snapshot: this._trackerService.getSnapshot(),
    });
  }
}

module.exports = { SlopceptionPanel };
