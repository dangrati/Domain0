import requests

ABUSE_API_KEY = 'fa3cf7ad39d402915df7c6f0a2465c1c3df3759430e4be3e877faa2b42960e4efe4fab275d1c4a25'

def check_abuse_ip(ip):
    try:
        url = 'https://api.abuseipdb.com/api/v2/check'
        headers = {
            'Key': ABUSE_API_KEY,
            'Accept': 'application/json'
        }
        params = {
            'ipAddress': ip,
            'maxAgeInDays': 90
        }
        response = requests.get(url, headers=headers, params=params)
        data = response.json()
        return {
            'abuseScore': data['data']['abuseConfidenceScore'],
            'totalReports': data['data']['totalReports']
        }
    except:
        return {'abuseScore': 0, 'totalReports': 0}

