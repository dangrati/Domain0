import os

OUI_FILE = os.path.join(os.path.dirname(__file__), 'oui.txt')

oui_dict = {}

def load_oui():
    global oui_dict
    with open(OUI_FILE, 'r', encoding='utf-8', errors='ignore') as f:
        for line in f:
            if '(hex)' in line:
                parts = line.split('(hex)')
                mac_prefix = parts[0].strip().replace('-', ':').upper()
                vendor = parts[1].strip()
                oui_dict[mac_prefix] = vendor

def get_vendor(mac):
    if not oui_dict:
        load_oui()
    prefix = mac.upper()[0:8]
    return oui_dict.get(prefix, 'Unknown')
