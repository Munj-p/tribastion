def write_txt(text: str, output_filepath: str):
    with open(output_filepath, "w") as f:
        f.write(text)
