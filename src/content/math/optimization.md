## Целевая функция, минимум и область

Оптимизация минимизирует f(w) на feasible set. Global minimum удовлетворяет f(w*)≤f(w) для всех допустимых w, local minimum — в некоторой окрестности. infimum может не достигаться, например f(x)=e^x на всей R имеет infimum 0. На границах области минимум может иметь ненулевой градиент. Для unconstrained differentiable задачи внутренний optimum требует ∇f=0.

## Выпуклые множества и функции

Множество выпукло, если любой отрезок между двумя его точками полностью в нём. Функция convex, если при α∈[0,1]:

$$
f(\alpha x+(1-\alpha)y)\le\alpha f(x)+(1-\alpha)f(y).
$$

Для differentiable convex функции $f(y)\ge f(x)+\nabla f(x)^T(y-x)$. В выпуклой области любой локальный минимум глобальный. Строгая выпуклость гарантирует максимум один minimizer (если существует). Для дважды дифференцируемой функции Hessian PSD на открытой выпуклой области эквивалентен выпуклости; PD — достаточное условие строгой.

## Сильная выпуклость и гладкость

Если $f(y)\ge f(x)+g(x)^T(y-x)+\frac\mu2\|y-x\|^2$ при μ>0, функция сильно выпукла. L-smooth — Lipschitz gradient, $\|g(x)-g(y)\|\le L\|x-y\|$. Для квадратичной PD c Hessian H: μ=λmin, L=λmax. Condition number L/μ влияет на скорость оптимизации. У Hessian PSD с нулевым направлением уникальность может отсутствовать.

## Ограничения, Лагранжиан и KKT

Для equality constraint h(w)=0 построим $\mathcal L(w,\lambda)=f(w)+\lambda^Th(w)$. Необходимые условия при constraint qualification: ∇w L=0 и h=0. Для $g_i(w)\le0$ KKT добавляют multipliers μ_i≥0, feasibility, stationarity и complementary slackness μ_i g_i=0. При выпуклой задаче и подходящих условиях KKT достаточны. Пример минимизировать x²+y² при x+y=1: 2x+λ=0 и 2y+λ=0, значит x=y=0.5.

## Регуляризация и proximal шаг

Empirical risk $L(w)=\frac1n\sum \ell(y_i,f_w(x_i))$. L2 penalty λ||w||² добавляет 2λw к градиенту, смягчает большую величину коэффициентов. L1 penalty λ||w||₁ недифференцируема в нуле, proximal gradient использует soft-threshold:
$$S_\tau(z)=\operatorname{sign}(z)\max(|z|-\tau,0).$$
Это способствует точным нулевым координатам. Для unconstrained convex L1 задача может иметь несколько решений.

~~~python
def soft_threshold(z, t):
    return max(0, z-t) if z >= 0 else min(0, z+t)

print([soft_threshold(x, 1) for x in [-3, -0.5, 0, 0.5, 3]])
~~~

## Loss, bias-variance и выбор цели

MSE convex по параметрам линейной модели, log-loss для logistic regression тоже convex в линейных параметрах. Нейросети обычно nonconvex, gradient method не гарантирует глобальный минимум. Выбор функции обучения связан с целью: MAE для медианного прогноза при абсолютной ошибке, MSE для условного среднего при squared loss, cross entropy для вероятностного прогноза. Regularization настраивают на validation, metric выбирают по бизнес-задаче независимо от удобства оптимизации.
