from scapy.all import ARP, Ether, srp
from utils.mac_vendor_lookup import get_vendor  # import vendor lookup

def scan_lan(ip_range="192.168.162.1/24"):
    devices = []
    try:
        arp = ARP(pdst=ip_range)
        ether = Ether(dst="ff:ff:ff:ff:ff:ff")
        packet = ether / arp
        result = srp(packet, timeout=2, verbose=False)[0]

        for _, received in result:
            vendor = get_vendor(received.hwsrc)
            devices.append({
                'ip': received.psrc,
                'mac': received.hwsrc,
                'vendor': vendor
            })

    except Exception as e:
        return {"error": str(e)}

    return devices
