import re
from typing import Dict, List, Any
from presidio_analyzer import AnalyzerEngine, PatternRecognizer, Pattern
from presidio_anonymizer import AnonymizerEngine

# Initialize engines
analyzer = AnalyzerEngine(supported_languages=["en"])
anonymizer = AnonymizerEngine()

# Custom recognizer for Aadhaar (Indian National ID)
# Format: 12 digits, often with spaces (e.g., 1234 5678 9012)
aadhaar_pattern = Pattern(
    name="aadhaar_pattern",
    regex=r"\b\d{4}\s?\d{4}\s?\d{4}\b",
    score=0.8
)
aadhaar_recognizer = PatternRecognizer(
    supported_entity="AADHAAR",
    patterns=[aadhaar_pattern]
)
analyzer.registry.add_recognizer(aadhaar_recognizer)

# Custom recognizer for PAN (Indian Tax ID)
# Format: 5 Letters, 4 Digits, 1 Letter (e.g., ABCDE1234F)
pan_pattern = Pattern(
    name="pan_pattern",
    regex=r"\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b",
    score=0.8
)
pan_recognizer = PatternRecognizer(
    supported_entity="PAN",
    patterns=[pan_pattern]
)
analyzer.registry.add_recognizer(pan_recognizer)

import uuid
from presidio_anonymizer.entities import OperatorConfig

def _get_masking_operator(entity_type: str) -> OperatorConfig:
    """Returns a masking operator tailored for specific entity types."""
    if entity_type == "EMAIL_ADDRESS":
        # johndoe@email.com -> j***@email.com
        return OperatorConfig(
            "custom",
            {"lambda": lambda x: x[0] + "***" + x[x.find("@"):] if "@" in x else "***"}
        )
    elif entity_type in ["PHONE_NUMBER", "AADHAAR", "PAN", "CREDIT_CARD"]:
        # Mask middle digits, keep first/last few
        return OperatorConfig(
            "custom",
            {"lambda": lambda x: x[:2] + "*" * (len(x) - 4) + x[-2:] if len(x) > 4 else "*" * len(x)}
        )
    return OperatorConfig("mask", {"chars_to_mask": 4, "masking_char": "*", "from_end": True})

def detect_and_redact_pii(text: str, mode: str = "redact") -> Dict[str, Any]:
    """
    Analyzes the text for PII, applies selected transformation (redact, mask, tokenize),
    and returns the structured results.
    """
    if not text:
        return {"pii_detected": [], "redacted_text": ""}

    # Entities to look for
    entities = [
        "EMAIL_ADDRESS", "PHONE_NUMBER", "PERSON", 
        "LOCATION", "ORGANIZATION", "CREDIT_CARD",
        "IP_ADDRESS", "AADHAAR", "PAN"
    ]
    
    # Analyze
    results = analyzer.analyze(text=text, entities=entities, language="en")
    
    # Configure Operators based on mode
    operators = {}
    if mode == "mask":
        for entity in entities:
            operators[entity] = _get_masking_operator(entity)
    elif mode == "tokenize":
        # Consistent tokenization for same values in the same run
        token_map = {}
        def tokenize_val(val):
            if val not in token_map:
                token_map[val] = f"TOKEN_{uuid.uuid4().hex[:8].upper()}"
            return token_map[val]
        
        for entity in entities:
            operators[entity] = OperatorConfig("custom", {"lambda": tokenize_val})
    else: # Default: redact
        for entity in entities:
            operators[entity] = OperatorConfig("replace", {"new_value": f"[{entity}]"})

    # Anonymize (apply transformation)
    anonymized_result = anonymizer.anonymize(
        text=text, 
        analyzer_results=results,
        operators=operators
    )
    
    # Format detected PII logic
    detected_list = []
    seen_values = set()
    
    # Priority sort to custom recognizers: AADHAAR and PAN
    sorted_results = sorted(results, key=lambda x: 0 if x.entity_type in ["AADHAAR", "PAN"] else 1)
    
    for res in sorted_results:
        value = text[res.start:res.end]
        if value not in seen_values:
            detected_list.append({
                "type": res.entity_type,
                "value": value
            })
            seen_values.add(value)
    
    return {
        "pii_detected": detected_list,
        "redacted_text": anonymized_result.text
    }
