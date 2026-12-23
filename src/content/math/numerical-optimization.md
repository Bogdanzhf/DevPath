## Градиентный спуск и шаг

Итерация $w_{t+1}=w_t-\eta\nabla f(w_t)$. Для f(w)=w², w_{t+1}=(1−2η)w_t, сходимость при 0<η<1. Для квадратичной $f(w)=\frac12 w^THw$ c H PD фиксированный GD сходится при 0<η<2/λmax. Шаг 1/L часто гарантирует убывание для L-smooth задач. При слишком низкой η сходимость медленная, при слишком высокой возможно колебание или рост.

## Batch, SGD, mini-batch и шум

Full gradient вычисляет среднее по всем n наблюдениям. SGD использует случайный пример, mini-batch — k примеров. При равномерном сэмплировании градиент батча несмещённая оценка полного градиента. Небольшой batch повышает variance и число обновлений, большой — стоимость итерации и может изменить динамику. Для воспроизводимости контролируй seed, shuffle и reduction. Не путай epoch, batch и шаг optimizer.

## Momentum, RMSProp и Adam

Momentum сглаживает направление через $v_t=\beta v_{t-1}+(1-\beta)g_t$ и update $w\leftarrow w-\eta v_t$ (конвенции масштаба различаются). RMSProp использует скользящую оценку squared gradient. Adam:

$$
m_t=\beta_1m_{t-1}+(1-\beta_1)g_t,\quad
v_t=\beta_2v_{t-1}+(1-\beta_2)g_t^2
$$
$$
\hat m_t=m_t/(1-\beta_1^t),\quad
\hat v_t=v_t/(1-\beta_2^t),\quad
w_t=w_{t-1}-\eta\hat m_t/(\sqrt{\hat v_t}+\epsilon).
$$

AdamW отделяет weight decay от gradient regularization. Нельзя считать Adam всегда лучшим по качеству обобщения.

## Newton и вторые порядки

Newton step $w_{t+1}=w_t-H(w_t)^{-1}g(w_t)$ использует локальную квадратичную модель. Реализация решает HΔ=g, не строит inverse. При положительно определённом H и хорошей точке возможно быстрое локальное сближение. Indefinite или ill-conditioned H может вести в неверном направлении; damping, trust-region и line search защищают. Для больших d Hessian O(d²) хранения дорог, используют L-BFGS или Hessian-vector products.

~~~python
import numpy as np
H = np.array([[4., 1.], [1., 3.]])
w = np.array([3., 2.])
g = H @ w - np.array([1., 2.])
print(w - np.linalg.solve(H, g))
~~~

## Проверка сходимости и устойчивость

Логируй loss, norm gradient, norm update, validation metric. Gradient clipping ограничивает норму градиента при exploding gradients, но не восстанавливает исчезающие. Признаки разных масштабов ухудшают conditioning; стандартизация, preconditioning и более подходящий lr могут помочь. Условие остановки должно учитывать итерации и настраиваемый tolerance, обнаруживать NaN/Inf, а качество модели проверять отдельно.

## Практическое обучение

Для задачи линейной регрессии сравни решение lstsq с GD на тех же стандартизованных данных. Проверь аналитический gradient finite differences, а затем train/validation loss. В SGD фиксированный шаг может оставить колебания около optimum; расписание lr меняет компромисс скорость/variance. При сравнении Optimizers используй одинаковую начальную точку, критерий и бюджет.
