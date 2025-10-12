const PROJECT_KEY = 'ai_lyrics_sync_project';
const HISTORY_KEY = 'ai_lyrics_sync_history';

// Save project to localStorage
export function saveProject(project) {
  try {
    const timestamp = new Date().toISOString();
    const projectData = {
      ...project,
      savedAt: timestamp
    };

    localStorage.setItem(PROJECT_KEY, JSON.stringify(projectData));

    // Save to history
    saveToHistory(projectData);

    return true;
  } catch (error) {
    console.error('Error saving project:', error);
    return false;
  }
}

// Load project from localStorage
export function loadProject() {
  try {
    const projectJSON = localStorage.getItem(PROJECT_KEY);
    if (projectJSON) {
      return JSON.parse(projectJSON);
    }
    return null;
  } catch (error) {
    console.error('Error loading project:', error);
    return null;
  }
}

// Save to history
function saveToHistory(project) {
  try {
    let history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    
    history.unshift(project);
    
    // Keep only last 10 projects
    if (history.length > 10) {
      history = history.slice(0, 10);
    }

    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch (error) {
    console.error('Error saving to history:', error);
  }
}

// Get project history
export function getProjectHistory() {
  try {
    const historyJSON = localStorage.getItem(HISTORY_KEY);
    return historyJSON ? JSON.parse(historyJSON) : [];
  } catch (error) {
    console.error('Error loading history:', error);
    return [];
  }
}

// Clear project
export function clearProject() {
  try {
    localStorage.removeItem(PROJECT_KEY);
    return true;
  } catch (error) {
    console.error('Error clearing project:', error);
    return false;
  }
}

// Export project as JSON file
export function exportProjectFile(project) {
  try {
    const projectJSON = JSON.stringify(project, null, 2);
    const blob = new Blob([projectJSON], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `lyrics-sync-${Date.now()}.json`;
    a.click();

    URL.revokeObjectURL(url);
    return true;
  } catch (error) {
    console.error('Error exporting project:', error);
    return false;
  }
}

// Import project from JSON file
export function importProjectFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const project = JSON.parse(event.target.result);
        resolve(project);
      } catch (error) {
        reject(new Error('Invalid project file'));
      }
    };

    reader.onerror = () => {
      reject(new Error('Error reading file'));
    };

    reader.readAsText(file);
  });
}

// Check storage availability
export function checkStorageAvailable() {
  try {
    const test = '__storage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch (e) {
    return false;
  }
}

// Get storage size
export function getStorageSize() {
  let total = 0;
  for (let key in localStorage) {
    if (localStorage.hasOwnProperty(key)) {
      total += localStorage[key].length + key.length;
    }
  }
  return total;
}

// Clear all app data
export function clearAllData() {
  try {
    localStorage.removeItem(PROJECT_KEY);
    localStorage.removeItem(HISTORY_KEY);
    return true;
  } catch (error) {
    console.error('Error clearing data:', error);
    return false;
  }
}