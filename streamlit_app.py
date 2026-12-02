"""Interactive Streamlit interface for the same ABS–SD engine as FastAPI."""
import os
from uuid import uuid4

import psycopg
import streamlit as st

from laboratorio.api import audit
from motor.ui import run_simulation

st.set_page_config(page_title="Gemelo digital · ABS–SD", layout="wide")
english = st.sidebar.selectbox("Idioma / Language", ["Español", "English"]) == "English"


def label(spanish, english_text):
    return english_text if english else spanish


names = {
    "fifo": label("Orden de llegada", "First in, first out"),
    "priority": label("Prioridad", "Priority"),
    "tuned": label("Reserva ajustada", "Tuned reserve"),
    "aging": label("Prioridad por antigüedad", "Priority aging"),
}
columns = {
    "arrivals": label("Llegadas", "Arrivals"),
    "completed": label("Atenciones terminadas", "Completed visits"),
    "max_queue": label("Cola máxima", "Peak queue"),
    "wait_censored": label("Espera media (min)", "Mean wait (min)"),
}

st.title(label("Motor del gemelo digital hospitalario", "Hospital digital twin engine"))
st.caption(label("Simulación ABS–SD con episodios sintéticos.", "ABS–SD simulation with synthetic episodes."))
with st.form("scenario"):
    left, middle, right = st.columns(3)
    seed = left.number_input(label("Semilla", "Seed"), min_value=0, max_value=2**32 - 1, value=1000)
    demand = middle.slider(label("Multiplicador de demanda", "Demand multiplier"), 0.0, 5.0, 1.0)
    policy = right.selectbox(label("Política", "Policy"), list(names), index=1, format_func=names.get)
    submitted = st.form_submit_button(label("Simular", "Simulate"), type="primary")

if submitted:
    st.session_state.simulation = run_simulation({
        "seed": seed, "config": {"demand": demand}, "policy": {"name": policy}, "compare": True,
    })
    if os.getenv("DATABASE_URL"):
        if "audit_session" not in st.session_state:
            st.session_state.audit_session = uuid4()
        try:
            audit(st.session_state.audit_session, "simulation", "streamlit", policy)
        except psycopg.Error:
            st.warning(label("No se pudo guardar el evento en PostgreSQL.", "Could not record the event in PostgreSQL."))

if "simulation" in st.session_state:
    run = st.session_state.simulation
    st.subheader(names[run["policy"]["name"]])
    for container, (key, title) in zip(st.columns(4), columns.items()):
        value = run["result"]["metrics"][key]
        container.metric(title, "—" if value is None else round(value, 2))
    st.subheader(label("Comparación de políticas", "Policy comparison"))
    st.dataframe([
        {label("Política", "Policy"): names[row["policy"]["name"]],
         **{title: row["metrics"][key] for key, title in columns.items()}}
        for row in run["comparisons"]
    ], hide_index=True)
