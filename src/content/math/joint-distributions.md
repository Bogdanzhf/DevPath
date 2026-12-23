## Совместное и маргинальное распределения

Для дискретной пары (X,Y) joint pmf $p(x,y)\ge0$, $\sum_{x,y}p(x,y)=1$. Маргинальное $p_X(x)=\sum_y p(x,y)$; условное $p(y|x)=p(x,y)/p_X(x)$ при положительном знаменателе. Для непрерывных densities суммы заменяются интегралами, условные плотности определяют через отношение joint и marginal density при корректных условиях. Отсюда следует независимость при факторизации joint.

## Условное ожидание и полная дисперсия

$$
E[Y]=E[E[Y|X]],\qquad
Var(Y)=E[Var(Y|X)]+Var(E[Y|X]).
$$

Первое — закон повторного ожидания, второе разделяет внутри- и межгрупповую изменчивость. В regression минимизатор expected squared loss для фиксированного x — E[Y|X=x]. Предсказуемая часть и irreducible conditional noise различаются. Для абсолютного loss оптимально условное медианное значение.

## Ковариация и корреляция

$$
Cov(X,Y)=E[(X-E X)(Y-E Y)]=E[XY]-E[X]E[Y].
$$

$Var(X+Y)=Var(X)+Var(Y)+2Cov(X,Y)$. При независимости с конечными вторыми моментами ковариация нулевая, обратное неверно: если X симметричен относительно 0, Y=X², то Cov=0 при зависимых X,Y. Pearson correlation $r=Cov/(\sigma_X\sigma_Y)$ определён при положительных дисперсиях, r∈[-1,1]. Он не измеряет причинность. Spearman — корреляция рангов с обработкой ties.

## Ковариационная матрица и линейные комбинации

Для вектора X с covariance C:
$$
Cov(AX+b)=ACA^T,\quad Var(w^TX)=w^TCw.
$$
Диагональ C — дисперсии, вне диагонали covariances. C симметрична и PSD. Correlation matrix нормализует C на standard deviations, требует ненулевых variances. В финансовом примере портфельная variance зависит не только от индивидуальных рисков, но и от ковариации активов.

~~~python
import numpy as np
X = np.array([[1., 4.], [2., 2.], [3., 0.]])
C = np.cov(X, rowvar=False, ddof=1)
w = np.array([1., 0.5])
print(C, w @ C @ w)
~~~

## Преобразования случайных величин

Для $Y=aX+b$ имеем E[Y]=aE[X]+b и Var(Y)=a²Var(X). Для монотонного differentiable g и invertible change of variable плотность $f_Y(y)=f_X(g^{-1}(y)) |(g^{-1})'(y)|$. При немонотонной g нужно суммировать contributions от прообразов. Для суммы независимых discrete X,Y: $P(X+Y=s)=\sum_x P(X=x)P(Y=s-x)$ (convolution).

## Simulations и зависимость в данных

Pearson ноль не означает отсутствие зависимости, scatterplot может показать нелинейную связь. При Simpson paradox агрегированная связь может поменять знак при разбиении на группы из-за состава выборки. При grouped/temporal observations независимость нарушается, поэтому random row-level split может привести к leakage. Разделяй marginal, conditional и causal claims.
