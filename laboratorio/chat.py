"""Bilingual, deterministic commands and experimental-model help."""
import re
import unicodedata


def normalize(message):
    plain = unicodedata.normalize("NFKD", message.casefold())
    return " ".join(re.findall(r"[a-z0-9]+", plain.encode("ascii", "ignore").decode()))


COMMANDS = (
    (r"(?:(?:activa|pon|cambia a|enable|turn on|switch to) )?(?:modo oscuro|dark mode)", "theme", "dark"),
    (r"(?:(?:activa|pon|cambia a|enable|turn on|switch to) )?(?:modo claro|light mode)", "theme", "light"),
    (r"(?:(?:cambia (?:el idioma )?a|ponlo en|switch to|change (?:the language )?to) )?(?:ingles|english)", "language", "en"),
    (r"(?:(?:cambia (?:el idioma )?a|ponlo en|switch to|change (?:the language )?to) )?(?:espanol|spanish)", "language", "es"),
)

ACK = {
    "dark": ("Modo oscuro activado.", "Dark mode enabled."),
    "light": ("Modo claro activado.", "Light mode enabled."),
    "en": ("Idioma cambiado a inglés.", "Language changed to English."),
    "es": ("Idioma cambiado a español.", "Language changed to Spanish."),
}


def answer(message, language):
    phrase = normalize(message)
    for pattern, kind, value in COMMANDS:
        if re.fullmatch(pattern, phrase):
            reply_lang = value if kind == "language" else language
            return {"reply": ACK[value][reply_lang == "en"], "language": reply_lang,
                    "action": {"type": kind, "value": value}}

    if re.search(r"\b(dataset|nhamcs|datos|data)\b", phrase):
        replies = (
            "NHAMCS 2022 es el conjunto de datos del módulo de aprendizaje automático. Esta simulación genera sus propios episodios sintéticos a partir de la semilla.",
            "NHAMCS 2022 is the machine learning dataset. This simulation generates its own synthetic episodes from the seed.",
        )
    elif re.search(r"\b(simulacion|simular|simulation|simulate|politicas|policies|fifo)\b", phrase):
        replies = (
            "El motor ABS–SD simula llegadas, colas y recursos hospitalarios. En la tabla puedes comparar cuatro políticas de atención con la misma demanda y semilla.",
            "The ABS–SD engine simulates arrivals, queues, and hospital resources. The table compares four scheduling policies with the same demand and seed.",
        )
    else:
        replies = (
            "Puedes decir «Modo oscuro», «Modo claro» o «Cambia a inglés». También puedes preguntar por la simulación, las políticas o el dataset NHAMCS.",
            "Try “Dark mode”, “Light mode”, or “Switch to Spanish”. You can also ask about the simulation, policies, or the NHAMCS dataset.",
        )
    return {"reply": replies[language == "en"], "language": language, "action": None}
