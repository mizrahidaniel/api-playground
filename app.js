// API Playground - Main Application Logic

class APIPlayground {
  constructor() {
    this.proxyUrl = 'http://localhost:8080/execute'; // Hex's proxy
    this.params = [];
    this.headers = [];
    this.currentCodeLang = 'curl';
    this.lastResponse = null;
    
    this.init();
  }

  init() {
    this.setupEventListeners();
    this.addDefaultParam();
  }

  setupEventListeners() {
    // Send request
    document.getElementById('send').addEventListener('click', () => this.sendRequest());
    
    // Enter key in URL input
    document.getElementById('url').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.sendRequest();
    });
    
    // Tabs (request)
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => this.switchTab(tab));
    });
    
    // Tabs (response)
    document.querySelectorAll('.response-tab').forEach(tab => {
      tab.addEventListener('click', () => this.switchResponseTab(tab));
    });
    
    // Add param/header
    document.getElementById('add-param').addEventListener('click', () => this.addParam());
    document.getElementById('add-header').addEventListener('click', () => this.addHeader());
    
    // Body type
    document.getElementById('body-type').addEventListener('change', (e) => {
      const editor = document.getElementById('body-content');
      editor.style.display = e.target.value === 'none' ? 'none' : 'block';
    });
    
    // Code language switcher
    document.querySelectorAll('.code-lang').forEach(btn => {
      btn.addEventListener('click', () => this.switchCodeLang(btn));
    });
    
    // Copy code
    document.getElementById('copy-code').addEventListener('click', () => this.copyCode());
  }

  switchTab(clickedTab) {
    const tabName = clickedTab.dataset.tab;
    
    // Update active tab
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    clickedTab.classList.add('active');
    
    // Show corresponding panel
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    document.getElementById(`${tabName}-tab`).classList.add('active');
  }

  switchResponseTab(clickedTab) {
    const tabName = clickedTab.dataset.tab;
    
    // Update active tab
    document.querySelectorAll('.response-tab').forEach(t => t.classList.remove('active'));
    clickedTab.classList.add('active');
    
    // Show corresponding panel
    document.querySelectorAll('.response-panel').forEach(p => p.classList.remove('active'));
    
    if (tabName === 'body') {
      document.getElementById('response-body-tab').classList.add('active');
    } else if (tabName === 'headers-resp') {
      document.getElementById('response-headers-tab').classList.add('active');
    } else if (tabName === 'code') {
      document.getElementById('response-code-tab').classList.add('active');
      this.updateCodeSnippet();
    }
  }

  addParam() {
    const container = document.getElementById('params-list');
    const row = this.createKVRow('param');
    container.appendChild(row);
  }

  addDefaultParam() {
    this.addParam();
  }

  addHeader() {
    const container = document.getElementById('headers-list');
    const row = this.createKVRow('header');
    container.appendChild(row);
  }

  createKVRow(type) {
    const row = document.createElement('div');
    row.className = 'kv-row';
    
    const keyInput = document.createElement('input');
    keyInput.type = 'text';
    keyInput.placeholder = 'Key';
    keyInput.className = `${type}-key`;
    
    const valueInput = document.createElement('input');
    valueInput.type = 'text';
    valueInput.placeholder = 'Value';
    valueInput.className = `${type}-value`;
    
    const removeBtn = document.createElement('button');
    removeBtn.textContent = '✕';
    removeBtn.addEventListener('click', () => row.remove());
    
    row.appendChild(keyInput);
    row.appendChild(valueInput);
    row.appendChild(removeBtn);
    
    return row;
  }

  collectParams() {
    const params = {};
    document.querySelectorAll('.kv-row').forEach(row => {
      if (row.closest('#params-list')) {
        const key = row.querySelector('.param-key').value.trim();
        const value = row.querySelector('.param-value').value.trim();
        if (key) params[key] = value;
      }
    });
    return params;
  }

  collectHeaders() {
    const headers = {};
    document.querySelectorAll('.kv-row').forEach(row => {
      if (row.closest('#headers-list')) {
        const key = row.querySelector('.header-key').value.trim();
        const value = row.querySelector('.header-value').value.trim();
        if (key) headers[key] = value;
      }
    });
    return headers;
  }

  buildURL() {
    const baseUrl = document.getElementById('url').value.trim();
    const params = this.collectParams();
    
    if (Object.keys(params).length === 0) return baseUrl;
    
    const url = new URL(baseUrl);
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });
    
    return url.toString();
  }

  async sendRequest() {
    const method = document.getElementById('method').value;
    const url = this.buildURL();
    const headers = this.collectHeaders();
    const bodyType = document.getElementById('body-type').value;
    
    let body = null;
    if (bodyType !== 'none') {
      body = document.getElementById('body-content').value.trim();
      if (bodyType === 'json' && body) {
        headers['Content-Type'] = 'application/json';
      }
    }
    
    // Show loading state
    const sendBtn = document.getElementById('send');
    const originalText = sendBtn.textContent;
    sendBtn.textContent = '⏳ Sending...';
    sendBtn.disabled = true;
    
    const startTime = Date.now();
    
    try {
      // Call Hex's proxy
      const proxyRequest = {
        method,
        url,
        headers,
        body: body || undefined
      };
      
      const response = await fetch(this.proxyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(proxyRequest)
      });
      
      const elapsed = Date.now() - startTime;
      
      // Parse proxy response
      const result = await response.json();
      
      this.lastResponse = {
        status: result.status,
        headers: result.headers || {},
        body: result.body,
        timing: result.timing || `${elapsed}ms`,
        request: { method, url, headers, body }
      };
      
      this.displayResponse();
      
    } catch (error) {
      this.displayError(error);
    } finally {
      sendBtn.textContent = originalText;
      sendBtn.disabled = false;
    }
  }

  displayResponse() {
    const { status, body, timing, headers } = this.lastResponse;
    
    // Show status bar
    const statusBar = document.getElementById('response-status');
    statusBar.classList.remove('hidden');
    
    const statusCode = document.getElementById('status-code');
    statusCode.textContent = `${status}`;
    statusCode.className = 'status-code ' + (status < 400 ? 'success' : 'error');
    
    document.getElementById('response-time').textContent = timing;
    
    // Display body (try to format JSON)
    let formattedBody = body;
    try {
      const parsed = JSON.parse(body);
      formattedBody = JSON.stringify(parsed, null, 2);
    } catch (e) {
      // Not JSON, use as-is
    }
    
    document.getElementById('response-body').textContent = formattedBody;
    
    // Display headers
    const headersText = Object.entries(headers)
      .map(([key, value]) => `${key}: ${value}`)
      .join('\n');
    document.getElementById('response-headers').textContent = headersText || 'No headers';
    
    // Update code snippet
    this.updateCodeSnippet();
  }

  displayError(error) {
    const statusBar = document.getElementById('response-status');
    statusBar.classList.remove('hidden');
    
    const statusCode = document.getElementById('status-code');
    statusCode.textContent = 'ERROR';
    statusCode.className = 'status-code error';
    
    document.getElementById('response-time').textContent = '';
    document.getElementById('response-body').textContent = `Error: ${error.message}\n\nMake sure Hex's proxy is running:\n\ngo run main.go --allowed-domains httpbin.org --port 8080`;
  }

  switchCodeLang(btn) {
    this.currentCodeLang = btn.dataset.lang;
    
    document.querySelectorAll('.code-lang').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    this.updateCodeSnippet();
  }

  updateCodeSnippet() {
    if (!this.lastResponse) return;
    
    const { request } = this.lastResponse;
    const { method, url, headers, body } = request;
    
    let snippet = '';
    
    if (this.currentCodeLang === 'curl') {
      snippet = this.generateCurl(method, url, headers, body);
    } else if (this.currentCodeLang === 'javascript') {
      snippet = this.generateJavaScript(method, url, headers, body);
    } else if (this.currentCodeLang === 'python') {
      snippet = this.generatePython(method, url, headers, body);
    }
    
    document.getElementById('code-snippet').textContent = snippet;
  }

  generateCurl(method, url, headers, body) {
    let cmd = `curl -X ${method} "${url}"`;
    
    Object.entries(headers).forEach(([key, value]) => {
      cmd += ` \\\n  -H "${key}: ${value}"`;
    });
    
    if (body) {
      cmd += ` \\\n  -d '${body}'`;
    }
    
    return cmd;
  }

  generateJavaScript(method, url, headers, body) {
    const headersObj = Object.keys(headers).length > 0
      ? `  headers: ${JSON.stringify(headers, null, 4)},\n`
      : '';
    
    const bodyLine = body
      ? `  body: ${JSON.stringify(body)},\n`
      : '';
    
    return `const response = await fetch("${url}", {
  method: "${method}",
${headersObj}${bodyLine}});

const data = await response.json();
console.log(data);`;
  }

  generatePython(method, url, headers, body) {
    const headersDict = Object.keys(headers).length > 0
      ? `headers = ${JSON.stringify(headers, null, 4)}\n`
      : '';
    
    const dataLine = body
      ? `,\n    data='${body}'`
      : '';
    
    return `import requests

${headersDict}response = requests.${method.toLowerCase()}(
    "${url}"${headersDict ? ',\n    headers=headers' : ''}${dataLine}
)

print(response.json())`;
  }

  copyCode() {
    const snippet = document.getElementById('code-snippet').textContent;
    navigator.clipboard.writeText(snippet);
    
    const btn = document.getElementById('copy-code');
    const originalText = btn.textContent;
    btn.textContent = '✓ Copied!';
    setTimeout(() => {
      btn.textContent = originalText;
    }, 2000);
  }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  new APIPlayground();
});
