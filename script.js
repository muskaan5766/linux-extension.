const outputDiv = document.getElementById('output');
const commandInput = document.getElementById('command-input');
const promptSpan = document.getElementById('prompt');

// --- 1. File System & Storage ---
const defaultFS = {
    'root': {
        'documents': {
            'readme.txt': "Welcome to Linux Terminal Extension.\nFile system changes are auto-saved."
        },
        'downloads': {},
        'notes': {}
    }
};

// Load saved state or use default
let fileSystem = JSON.parse(localStorage.getItem('linux_fs')) || defaultFS;
let pathStack = ['root'];
let currentDir = fileSystem['root'];
let commandHistory = [];
let historyIndex = -1;

function saveSystem() {
    localStorage.setItem('linux_fs', JSON.stringify(fileSystem));
}

// --- 2. Helper Functions ---
function updatePrompt() {
    const pathString = pathStack.join('/');
    promptSpan.innerText = `root@linux:/${pathString}$`;
}

function printToScreen(text, isCommand = false) {
    const div = document.createElement('div');
    div.className = 'line';
    if (isCommand) {
        div.innerHTML = `<span class="prompt-text">${promptSpan.innerText}</span> ${text}`;
    } else {
        div.innerHTML = text; // allow HTML for styling
    }
    outputDiv.appendChild(div);
    window.scrollTo(0, document.body.scrollHeight);
}

// --- 3. Commands ---
const commands = {
    help: () => `
    Available Commands:
    -------------------
    ls        List directory contents
    cd [dir]  Change directory (.. for parent)
    mkdir     Create directory
    touch     Create file
    rm [name] Remove file or directory
    cat [file] Read file contents
    pwd       Print working directory
    clear     Clear the terminal screen
    whoami    Display current user
    date      Display date and time
    reset     Factory reset the file system
    `,

    clear: () => { outputDiv.innerHTML = ''; return ''; },
    whoami: () => "root",
    date: () => new Date().toString(),
    pwd: () => '/' + pathStack.join('/'),
    
    reset: () => {
        localStorage.removeItem('linux_fs');
        location.reload();
        return "System resetting...";
    },

    ls: () => {
        const items = Object.keys(currentDir);
        if (items.length === 0) return "(empty)";
        return items.map(item => {
            return (typeof currentDir[item] !== 'string') 
                ? `<span class="dir">${item}/</span>` 
                : `<span class="file">${item}</span>`;
        }).join('  ');
    },

    mkdir: (args) => {
        const name = args[0];
        if (!name) return "usage: mkdir <name>";
        if (currentDir[name]) return `Error: '${name}' exists`;
        currentDir[name] = {};
        saveSystem();
        return `Created directory: ${name}`;
    },

    touch: (args) => {
        const name = args[0];
        if (!name) return "usage: touch <name>";
        if (currentDir[name]) return `Error: '${name}' exists`;
        currentDir[name] = "";
        saveSystem();
        return `Created file: ${name}`;
    },

    rm: (args) => {
        const name = args[0];
        if (!name) return "usage: rm <name>";
        if (currentDir[name] === undefined) return `Error: '${name}' not found`;
        delete currentDir[name];
        saveSystem();
        return `Removed: ${name}`;
    },

    cat: (args) => {
        const name = args[0];
        if (!name) return "usage: cat <name>";
        const target = currentDir[name];
        if (target === undefined) return `cat: ${name}: No such file`;
        if (typeof target !== 'string') return `cat: ${name}: Is a directory`;
        return target.replace(/\n/g, "<br>");
    },

    cd: (args) => {
        const target = args[0];
        if (!target) return "usage: cd <dir>";
        
        if (target === '..') {
            if (pathStack.length > 1) {
                pathStack.pop();
                currentDir = fileSystem['root'];
                for (let i = 1; i < pathStack.length; i++) currentDir = currentDir[pathStack[i]];
                updatePrompt();
                return '';
            }
            return "Already at root /";
        }

        if (currentDir[target] && typeof currentDir[target] !== 'string') {
            pathStack.push(target);
            currentDir = currentDir[target];
            updatePrompt();
            return '';
        }
        return `bash: cd: ${target}: No such directory`;
    }
};

// --- 4. Event Listener ---
commandInput.addEventListener('keydown', function(e) {
    if (e.key === 'ArrowUp') {
        if (historyIndex < commandHistory.length - 1) {
            historyIndex++;
            this.value = commandHistory[commandHistory.length - 1 - historyIndex];
        }
        e.preventDefault();
        return;
    }
    if (e.key === 'ArrowDown') {
        if (historyIndex > 0) {
            historyIndex--;
            this.value = commandHistory[commandHistory.length - 1 - historyIndex];
        } else {
            historyIndex = -1;
            this.value = '';
        }
        e.preventDefault();
        return;
    }

    if (e.key === 'Enter') {
        const input = this.value.trim();
        if (input) {
            commandHistory.push(input);
            historyIndex = -1;
            printToScreen(input, true);
            const parts = input.split(' ');
            const cmd = parts[0];
            const args = parts.slice(1);
            
            if (commands[cmd]) {
                const result = commands[cmd](args);
                if (result) printToScreen(result);
            } else {
                printToScreen(`bash: ${cmd}: command not found`);
            }
        } else {
            printToScreen("", true);
        }
        this.value = '';
    }
});