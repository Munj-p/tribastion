import pandas as pd

def parse_csv(filepath):
    df = pd.read_csv(filepath)
    return df.to_string()
