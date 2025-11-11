from ping3 import ping

def run_ping(ip):
    result = ping(ip)
    return round(result * 1000, 2) if result else None
