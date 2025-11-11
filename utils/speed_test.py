import speedtest

def run_speed_test():
    st = speedtest.Speedtest()
    st.download()
    st.upload()
    return {
        'download': round(st.results.download / 1e6, 2),
        'upload': round(st.results.upload / 1e6, 2),
        'ping': round(st.results.ping, 2)
    }

