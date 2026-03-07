import pandas as pd
from io import StringIO

def write_xlsx(text: str, output_filepath: str):
    # Attempt to read the space separated string back to a dataframe 
    # (since we dumped it to string in the parser previously)
    try:
        df = pd.read_csv(StringIO(text), sep="\s+")
        df.to_excel(output_filepath, index=False)
    except Exception:
        # Fallback to single text cell if it fails to parse
        df = pd.DataFrame([text])
        df.to_excel(output_filepath, index=False, header=False)
