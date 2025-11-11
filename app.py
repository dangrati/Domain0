from flask import Flask, render_template, jsonify, request, send_file, redirect
from threading import Thread
from capture import start_sniffing, stop_sniffing, clear_packets, packet_queue, capturing
from utils.speed_test import run_speed_test
from utils.ping_test import run_ping
from utils.abuse_lookup import check_abuse_ip
from utils.lan_scanner import scan_lan
from collections import defaultdict, Counter
import json
import ipaddress
import requests

app = Flask(__name__)
ip_cache = {}

# ----------------------
# IP Lookup Route
# ----------------------
@app.route('/iplookup', methods=['GET'])
def ip_lookup():
    ip = request.args.get('ip')
    if not ip:
        return redirect('/')
    try:
        info = get_ip_info(ip)
    except Exception as e:
        info = {
            'ip': ip,
            'country': 'N/A',
            'org': 'N/A',
            'abuseScore': '-',
            'suspicious': '-',
            'error': str(e)
        }
    return render_template('index.html', ip_info=info)

# ----------------------
# Index
# ----------------------
@app.route('/')
def index():
    return render_template('index.html')

# ----------------------
# LAN Scanner
# ----------------------
@app.route('/lan-scan')
def lan_scan():
    return jsonify(scan_lan())

# ----------------------
# Packet Capture APIs
# ----------------------
@app.route('/packets')
def packets():
    data = []
    temp_queue = []
    while not packet_queue.empty():
        pkt = packet_queue.get()
        data.append(pkt)
        temp_queue.append(pkt)
    for pkt in temp_queue:
        packet_queue.put(pkt)
    return jsonify(data)

@app.route('/protocol-stats')
def protocol_stats():
    temp_list = list(packet_queue.queue)
    counter = Counter(pkt['proto'] for pkt in temp_list)
    return jsonify(counter)

@app.route('/ip-summary')
def ip_summary():
    temp_list = list(packet_queue.queue)
    traffic_counter = defaultdict(int)
    bandwidth_counter = defaultdict(int)

    for pkt in temp_list:
        if is_public_ip(pkt['dst']):
            traffic_counter[pkt['dst']] += 1
            bandwidth_counter[pkt['dst']] += pkt.get('length', 0)

    result = []
    for ip, count in traffic_counter.items():
        info = get_ip_info(ip)
        info['traffic'] = count
        info['bytes'] = bandwidth_counter[ip]
        result.append(info)

    return jsonify(result)

def is_public_ip(ip):
    try:
        addr = ipaddress.ip_address(ip)
        return not (addr.is_private or addr.is_link_local or addr.is_loopback or addr.is_multicast)
    except ValueError:
        return False

def get_ip_info(ip):
    if ip in ip_cache:
        return ip_cache[ip]
    try:
        resp = requests.get(f'https://ipinfo.io/{ip}/json?token=44cb34a31e121c')  # Replace with your token
        data = resp.json()
        abuse = check_abuse_ip(ip)
        info = {
            'ip': ip,
            'country': data.get('country', 'Unknown'),
            'org': data.get('org', 'Unknown'),
            'suspicious': abuse['abuseScore'] >= 75,
            'abuseScore': abuse['abuseScore']
        }
        ip_cache[ip] = info
        return info
    except:
        return {'ip': ip, 'country': 'Error', 'org': 'Error', 'suspicious': False, 'abuseScore': 0}

# ----------------------
# Start/Stop/Clear/Download
# ----------------------
@app.route('/start')
def start():
    if not capturing['active']:
        capturing['active'] = True
        Thread(target=start_sniffing, daemon=True).start()
    return jsonify({'status': 'started'})

@app.route('/stop')
def stop():
    capturing['active'] = False
    return jsonify({'status': 'stopped'})

@app.route('/clear')
def clear():
    clear_packets()
    return jsonify({'status': 'cleared'})

@app.route('/download')
def download():
    data = []
    while not packet_queue.empty():
        data.append(packet_queue.get())
    filepath = 'logs.json'
    with open(filepath, 'w') as f:
        json.dump(data, f)
    return send_file(filepath, as_attachment=True)

# ----------------------
# Speed Test & Ping
# ----------------------
@app.route('/speedtest')
def speedtest():
    return jsonify(run_speed_test())

@app.route('/ping', methods=['POST'])
def ping():
    ip = request.json.get('ip')
    return jsonify({'latency': run_ping(ip)})

# ----------------------
# Start Server
# ----------------------
if __name__ == '__main__':
    Thread(target=start_sniffing, daemon=True).start()
    app.run(debug=True)
