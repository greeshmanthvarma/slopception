const vscode = require('vscode');
const { SlopceptionPanel } = require('./panel');
const { TrackerService } = require('./tracker');

let trackerService = null;
let hasShownTrackerError = false;

function activate(context) {
  trackerService = new TrackerService(context);
  trackerService.on('update', snapshot => {
    const error = snapshot && snapshot.websocket ? snapshot.websocket.error : '';
    if (error && !hasShownTrackerError) {
      hasShownTrackerError = true;
      vscode.window.showErrorMessage(`Slopception tracker failed to start: ${error}`);
    }
    if (!error) {
      hasShownTrackerError = false;
    }
  });
  context.subscriptions.push({
    dispose: () => {
      if (trackerService) {
        trackerService.dispose();
        trackerService = null;
      }
    },
  });

  context.subscriptions.push(
    vscode.commands.registerCommand('slopception.start', () => {
      SlopceptionPanel.createOrShow(context, trackerService);
    })
  );
}

function deactivate() {
  if (trackerService) {
    trackerService.dispose();
    trackerService = null;
  }
}

module.exports = { activate, deactivate };
