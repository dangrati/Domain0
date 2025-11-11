window.onload = function () {
    setupPacketTable();
    setupProtocolChart();
    setupTrafficChart();
    loadIPSummary();
    fetchPublicIP();

    // Show dashboard initially
    showDashboard();

    // Update IP summary every 5 seconds
    setInterval(loadIPSummary, 5000);
};

// Fetch and display user's public IP
function fetchPublicIP() {
    fetch('https://api.ipify.org?format=json')
        .then(res => res.json())
        .then(data => {
            document.getElementById('publicIP').innerText = data.ip;
        })
        .catch(() => {
            document.getElementById('publicIP').innerText = 'Unavailable';
        });
}

// Load live packet table
function setupPacketTable() {
    const tbody = document.querySelector('#packetTable tbody');
    setInterval(() => {
        fetch('/packets')
            .then(res => res.json())
            .then(data => {
                tbody.innerHTML = '';
                data.forEach(pkt => {
                    const row = document.createElement('tr');
                    row.innerHTML = `<td>${pkt.src}</td><td>${pkt.dst}</td><td>${pkt.proto}</td>`;
                    tbody.appendChild(row);
                });
            });
    }, 1000);
}

// Bar chart: Protocol statistics
function setupProtocolChart() {
    const ctx = document.getElementById('protocolChart').getContext('2d');
    const protocolChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: 'Protocol Count',
                data: [],
                backgroundColor: 'rgba(52, 152, 219, 0.6)'
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: { beginAtZero: true }
            }
        }
    });

    setInterval(() => {
        fetch('/protocol-stats')
            .then(res => res.json())
            .then(data => {
                protocolChart.data.labels = Object.keys(data);
                protocolChart.data.datasets[0].data = Object.values(data);
                protocolChart.update();
            });
    }, 3000);
}

// Line chart: Total bytes over time
function setupTrafficChart() {
    const ctx = document.getElementById('trafficChart').getContext('2d');
    const trafficChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Total Traffic (Bytes)',
                data: [],
                backgroundColor: 'rgba(46, 204, 113, 0.4)',
                borderColor: 'rgba(46, 204, 113, 1)',
                borderWidth: 2,
                fill: true,
                tension: 0.3,
                pointRadius: 2
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function (value) {
                            if (value > 1024 * 1024) return (value / (1024 * 1024)).toFixed(1) + ' MB';
                            if (value > 1024) return (value / 1024).toFixed(1) + ' KB';
                            return value + ' B';
                        }
                    }
                },
                x: {
                    ticks: {
                        maxRotation: 90,
                        minRotation: 45
                    }
                }
            }
        }
    });

    setInterval(() => {
        fetch('/ip-summary')
            .then(res => res.json())
            .then(data => {
                const totalBytes = data.reduce((sum, ip) => sum + ip.bytes, 0);
                const now = new Date().toLocaleTimeString();

                if (trafficChart.data.labels.length >= 20) {
                    trafficChart.data.labels.shift();
                    trafficChart.data.datasets[0].data.shift();
                }

                trafficChart.data.labels.push(now);
                trafficChart.data.datasets[0].data.push(totalBytes);
                trafficChart.update();
            });
    }, 5000);
}

// Load IP summary table
function loadIPSummary() {
    fetch('/ip-summary')
        .then(res => res.json())
        .then(data => {
            const container = document.getElementById('ipSummary');
            container.innerHTML = '<h2 class="sticky-heading">IP Traffic Summary</h2>';
            const table = document.createElement('table');
            table.classList.add('ip-summary-table');
            table.innerHTML = `
                <thead>
                    <tr>
                        <th>IP</th>
                        <th>Traffic</th>
                        <th>Bytes</th>
                        <th>Country</th>
                        <th>Org</th>
                        <th>Abuse Score</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.map(ip => `
                        <tr class="${ip.suspicious ? 'suspicious' : ''}">
                            <td>${ip.ip}</td>
                            <td>${ip.traffic}</td>
                            <td>${formatBytes(ip.bytes)}</td>
                            <td>${ip.country}</td>
                            <td>${ip.org}</td>
                            <td>${ip.abuseScore >= 75 ? '⚠️ ' : ''}${ip.abuseScore}</td>
                        </tr>`).join('')}
                </tbody>
            `;
            container.appendChild(table);
        });
}

// Convert bytes to KB/MB readable format
function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

// Capture controls
function startCapture() {
    fetch('/start').then(() => alert('Capture started'));
}

function stopCapture() {
    fetch('/stop').then(() => alert('Capture stopped'));
}

function clearLogs() {
    fetch('/clear').then(() => alert('Logs cleared'));
    document.querySelector('#packetTable tbody').innerHTML = '';
}

function downloadLogs() {
    window.location.href = '/download';
}

// ✅ Updated Speed Test
function runSpeedTest() {
    const loadingDiv = document.getElementById('speedLoading');
    const resultDiv = document.getElementById('speedResults');

    // Show loading spinner
    loadingDiv.style.display = 'flex';
    resultDiv.style.display = 'none';

    fetch('/speedtest')
        .then(res => res.json())
        .then(data => {
            document.getElementById('downloadSpeed').innerText = data.download;
            document.getElementById('uploadSpeed').innerText = data.upload;
            document.getElementById('pingSpeed').innerText = data.ping;

            // Show results, hide spinner
            loadingDiv.style.display = 'none';
            resultDiv.style.display = 'block';
        })
        .catch(() => {
            loadingDiv.style.display = 'none';
            alert('Speed test failed');
        });
}

// Ping test
function runPing() {
    const ip = document.getElementById('pingInput').value;
    const resultDiv = document.getElementById('pingResult');
    resultDiv.innerText = 'Pinging...';

    fetch('/ping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ip })
    })
    .then(res => res.json())
    .then(data => {
        resultDiv.innerText = `Latency: ${data.latency} ms`;
    })
    .catch(() => {
        resultDiv.innerText = 'Ping failed';
    });
}

// LAN scan
function performLANScan() {
    const resultDiv = document.getElementById('lanScanResult');
    resultDiv.innerText = 'Scanning...';

    fetch('/lan-scan')
        .then(res => res.json())
        .then(devices => {
            if (devices.error) {
                resultDiv.innerHTML = `<p style="color:red;">Error: ${devices.error}</p>`;
            } else if (devices.length === 0) {
                resultDiv.innerHTML = '<p>No devices found.</p>';
            } else {
                const table = `
                   <table class="ip-summary-table" style="margin: 0 auto;">
                        <thead><tr><th>IP Address</th><th>MAC Address</th><th>Device Type</th></tr></thead>
                        <tbody>
                            ${devices.map(d => `<tr><td>${d.ip}</td><td>${d.mac}</td><td>${d.vendor}</td></tr>`).join('')}
                        </tbody>
                    </table>
                `;
                resultDiv.innerHTML = table;
            }
        });
}

// View toggling
function showDashboard() {
    document.querySelector('.dashboard').style.display = 'block';
    document.getElementById('lanScannerPanel').style.display = 'none';
    document.getElementById('speedPanel').style.display = 'none';
}

function showLANScanner() {
    document.querySelector('.dashboard').style.display = 'none';
    document.getElementById('lanScannerPanel').style.display = 'block';
    document.getElementById('speedPanel').style.display = 'none';
}

function showSpeedPanel() {
    document.querySelector('.dashboard').style.display = 'none';
    document.getElementById('lanScannerPanel').style.display = 'none';
    document.getElementById('speedPanel').style.display = 'block';
}
