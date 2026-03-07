def write_sql(text: str, output_filepath: str):
    with open(output_filepath, "w") as f:
        f.write(text)
