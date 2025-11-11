from scapy.all import sniff
from queue import Queue
import ipaddress

packet_queue = Queue()
capturing = {'active': True}

def is_public_ip(ip):
    try:
        addr = ipaddress.ip_address(ip)
        return not (addr.is_private or addr.is_link_local or addr.is_loopback or addr.is_multicast)
    except ValueError:
        return False

def packet_callback(packet):
    if not capturing['active']:
        return
    try:
        ip_layer = packet[0][1]
        transport_layer = packet[0][2]

        src = ip_layer.src
        dst = ip_layer.dst
        proto = transport_layer.name
        length = len(packet)

        if is_public_ip(dst):
            packet_queue.put({
                'src': src,
                'dst': dst,
                'proto': proto,
                'length': length
            })
    except:
        pass

def start_sniffing():
    sniff(prn=packet_callback, store=False)

def stop_sniffing():
    capturing['active'] = False

def clear_packets():
    while not packet_queue.empty():
        packet_queue.get()
