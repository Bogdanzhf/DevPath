from pathlib import Path

import pandas as pd
import plotly.express as px
import seaborn as sns
import streamlit as st
from matplotlib.figure import Figure


@st.cache_data
def read_week(data: bytes):
    from io import BytesIO

    df = pd.read_csv(BytesIO(data))
    if df.duplicated(["day", "channel"]).any() or df.isna().any().any():
        raise ValueError("Дубли или пропуски в данных")
    if not ((df.views > 0) & df.contacts.between(0, df.views)).all():
        raise ValueError("Нарушена воронка")
    return df


st.title("Контакты по объявлениям")
frame = read_week(Path(__file__).with_name("week.csv").read_bytes())
channels = list(frame.channel.unique())
selected = st.multiselect("Каналы", channels, default=channels)
start, end = st.slider("Дни недели", 1, 7, (1, 7))
subset = frame[frame.channel.isin(selected) & frame.day.between(start, end)]
if subset.empty:
    st.info("Выбери хотя бы один канал")
    st.stop()

daily = subset.groupby("day", as_index=False)[["views", "contacts"]].sum()
daily["rate"] = 100 * daily.contacts / daily.views
a, b, c = st.columns(3)
a.metric("Просмотры", int(daily.views.sum()))
b.metric("Контакты", int(daily.contacts.sum()))
c.metric("Конверсия", f"{100*daily.contacts.sum()/daily.views.sum():.2f}%")

chart = px.line(daily, x="day", y="rate", markers=True, hover_data=["contacts","views"],
                labels={"day":"День", "rate":"Конверсия, %", "views":"Просмотры", "contacts":"Контакты"})
st.plotly_chart(chart)
fig = Figure(figsize=(8, 3), layout="constrained")
ax = fig.subplots()
sns.barplot(data=subset, x="day", y="contacts", hue="channel", errorbar=None, ax=ax)
ax.set(xlabel="День", ylabel="Контакты")
ax.legend(title="Канал")
st.pyplot(fig)
st.dataframe(daily)
st.download_button("Скачать данные", daily.to_csv(index=False).encode("utf-8-sig"), "daily.csv")
