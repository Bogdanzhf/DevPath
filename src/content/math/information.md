## Самоинформация и энтропия

Для события с вероятностью p>0 самоинформация $I=-\log_b p$. Нечастое событие несёт больше информации в этой модели. Энтропия discrete distribution:
$$
H(P)=-\sum_i p_i\log_b p_i,\quad 0\log0:=0.
$$
Основание 2 — биты, e — nats. Для K классов H≤log K с равенством при uniform distribution, H=0 для deterministic. Непрерывная differential entropy может быть отрицательной и зависеть от координат, в отличие от дискретной.

## Кросс-энтропия и KL

$$
H(P,Q)=-\sum_i p_i\log q_i,\qquad
D_{KL}(P\|Q)=\sum_i p_i\log\frac{p_i}{q_i}=H(P,Q)-H(P).
$$

KL≥0 и равна 0 при совпадении законов (на support). Если p_i>0, q_i=0, divergence и cross entropy бесконечны. KL не симметрична и не удовлетворяет triangle inequality, поэтому не метрика. При фиксированном P минимизация cross entropy эквивалентна минимизации KL. Используй одинаковое основание логарифма.

## Log-loss и log-likelihood

Для binary y∈{0,1} $BCE=-y\ln p-(1-y)\ln(1-p)$. При one-hot target multiclass cross entropy =−ln predicted probability истинного класса. NLL — отрицательный log-likelihood; для независимых данных сумма log probabilities, средняя reduction делит на n. Cross entropy в классификации работает с logits через log-softmax; clipping probabilities изменяет loss, его следует рассматривать как численный компромисс.

~~~python
from math import exp, log1p
def bce_from_logit(z, y):
    return max(z, 0) - y*z + log1p(exp(-abs(z)))
print(bce_from_logit(1000, 0), bce_from_logit(1000, 1))
~~~

## Совместная и условная энтропия

Для дискретных X,Y: H(X,Y)=H(X)+H(Y|X). Условная энтропия H(Y|X) есть среднее энтропии условного распределения. Mutual information:
$$
I(X;Y)=H(Y)-H(Y|X)=D_{KL}(P_{XY}\|P_XP_Y).
$$
I≥0 и симметрична. Для независимых X,Y I=0; при детерминированной связи Y=f(X), I=H(Y). MI измеряет зависимость, но не устанавливает причинность. Для непрерывных величин взаимную информацию оценивают с дополнительными assumptions.

## Jensen–Shannon и perplexity

Jensen–Shannon divergence использует M=(P+Q)/2:
$$
JS(P,Q)=\tfrac12 KL(P\|M)+\tfrac12 KL(Q\|M).
$$
Симметрична и ограничена ln2 при натуральном логарифме. Square root JS является метрикой на distributions. Perplexity в language modeling = exp(mean NLL) при натуральном log, сравнивается при одинаковой токенизации и методе агрегации. Нельзя сравнивать perplexity моделей с разными tokenizer как чистый показатель качества без контекста.

## Information gain и применение в ML

Decision tree может выбирать split, максимизирующий information gain = H(parent) − weighted mean H(children). Gini impurity использует 1−Σp_i² и даёт сходную, но не идентичную стратегию. MI полезна при feature selection, однако оценивание по малой выборке может быть biased и зависит от discretization/estimator. В LLM temperature изменяет распределение softmax и entropy; влияние на реальную полезность генерации проверяют эмпирически.
