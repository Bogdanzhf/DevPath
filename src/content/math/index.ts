import type { Question } from '../../curriculum';
import { parseSections, type Detail } from '../python-core';
const files=import.meta.glob<string>('./*.md',{eager:true,query:'?raw',import:'default'});
function numeric(prompt:string,answer:string,explanation:string):Question {
  return {prompt,answer,explanation,math:true,tolerance:1e-6};
}
function choice(prompt:string,answer:string,wrong:string[],explanation:string):Question {
  const options=[...wrong];
  options.splice(Array.from(prompt).reduce((sum,char)=>sum+char.charCodeAt(0),0)%(wrong.length+1),0,answer);
  return {prompt,answer,options,explanation};
}
function detail(id:string,objectives:string[],sources:Detail['sources'],questions:Question[]):Detail {
  return {sections:parseSections(files['./'+id+'.md']),objectives,sources,questions,version:'Математика для ML и Data Science'};
}
export const mathDetails:Record<string,Detail>={
  "algebra": detail("algebra",["Работать с числовыми множествами, ОДЗ и неравенствами","Вычислять степени, логарифмы и суммы","Корректно учитывать единицы и точность"],[{"label":"MIT 18.01SC — Single Variable Calculus","href":"https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/"},{"label":"Mathematics for Machine Learning — Deisenroth, Faisal, Ong","href":"https://mml-book.github.io/book/mml-book.pdf"},{"label":"Python — math","href":"https://docs.python.org/3.14/library/math.html"}],[
    numeric("Чему равно log₂(32)?", "5", "2^5=32."),
    numeric("Реши 3x−6=0.", "2", "3x=6, x=2."),
    numeric("Сумма первых пяти членов геометрической прогрессии 1, 1/2, ...?", "31/16", "(1−(1/2)^5)/(1−1/2)=31/16."),
    numeric("Найди положительный корень x²−5x+6=0, больший из двух.", "3", "(x−2)(x−3)=0."),
    numeric("На сколько процентов увеличится 100 после двух последовательных повышений на 10%? Введи число в процентах.", "21", "100·1.1²=121, прирост 21%."),
    choice("Когда меняется знак неравенства при умножении?", "При отрицательном множителе", ["При положительном","Никогда"], "Например 1<2, но −1>−2."),
  ]),
  "functions-graphs": detail("functions-graphs",["Анализировать графики и композиции","Вычислять activation functions","Понимать устойчивый softmax"],[{"label":"MIT 18.01SC — Single Variable Calculus","href":"https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/"},{"label":"Mathematics for Machine Learning — Deisenroth, Faisal, Ong","href":"https://mml-book.github.io/book/mml-book.pdf"}],[
    numeric("f(x)=x², g(x)=x+1. f(g(2))?", "9", "g(2)=3, квадрат 9."),
    numeric("Сигмоида при z=0?", "0.5", "1/(1+e^0)=1/2."),
    numeric("Softmax logits [1000,1000,1000]: вероятность первого класса?", "1/3", "Вычитание максимума даёт одинаковые веса."),
    numeric("Для f(x)=2x+3 найди f⁻¹(11).", "4", "Решаем 2x+3=11."),
    numeric("log-odds при p=0.8 (натуральный логарифм)?", "ln(4)", "p/(1-p)=4."),
    choice("Прибавление одного числа ко всем logits меняет softmax?", "Нет", ["Да всегда","Только при двух классах"], "Общий множитель exp(c) сокращается."),
  ]),
  "combinatorics": detail("combinatorics",["Различать порядок и повторения","Считать сочетания и размещения","Применять включения-исключения"],[{"label":"MIT 6.042J — Mathematics for Computer Science","href":"https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/"},{"label":"MIT 6.041SC — Probabilistic Systems Analysis","href":"https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/"}],[
    numeric("Сколько неупорядоченных троек из 8 различных объектов?", "56", "C(8,3)=56."),
    numeric("Сколько упорядоченных пар без повторений из пяти?", "20", "5·4=20."),
    numeric("Сколько различных перестановок AABB?", "6", "4!/(2!·2!)=6."),
    numeric("Из 15 пользователей A=8, B=9, пересечение 4. Сколько в A∪B?", "13", "8+9−4=13."),
    numeric("Сколько подмножеств у 6 элементов, включая пустое?", "64", "2^6."),
    choice("Когда удобна формула сочетаний?", "Порядок не важен и повторов нет", ["Порядок важен","Выбор всегда с возвратом"], "C(n,k) считает неупорядоченные наборы."),
  ]),
  "linear": detail("linear",["Работать с векторами, нормами и базисом","Считать cosine, dot и проекцию","Понимать масштабирование признаков"],[{"label":"MIT 18.06 — Linear Algebra","href":"https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/"},{"label":"Mathematics for Machine Learning — Deisenroth, Faisal, Ong","href":"https://mml-book.github.io/book/mml-book.pdf"}],[
    numeric("x=(3,−4). L2-норма?", "5", "√(9+16)=5."),
    numeric("x=(1,2), y=(3,−1). Dot product?", "1", "1·3+2·(−1)=1."),
    numeric("Вектор 2·(1,2)−(3,−1). Введи координаты.", "-1;5", "(2,4)−(3,−1)=(−1,5)."),
    numeric("Проекция (3,4) на span((1,0)).", "3;0", "Коэффициент 3, направление (1,0)."),
    numeric("Cosine similarity (1,1) и (1,0)?", "1/sqrt(2)", "Dot=1, нормы √2 и 1."),
    choice("Линейно независимы ли (1,2) и (2,4)?", "Нет", ["Да","Только если нормировать"], "Второй — два первых."),
  ]),
  "matrix-analysis": detail("matrix-analysis",["Понимать shapes и матричные операции","Считать det, trace, inverse","Использовать матрицы в ML"],[{"label":"MIT 18.06 — Linear Algebra","href":"https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/"},{"label":"NumPy — Linear algebra reference","href":"https://numpy.org/doc/stable/reference/routines.linalg.html"}],[
    numeric("A=[[1,2],[3,4]], x=(1,2). Вычисли Ax.", "5;11", "[1+4,3+8]."),
    numeric("det([[2,1],[1,3]])?", "5", "2·3−1·1=5."),
    numeric("След матрицы [[4,2],[3,−1]]?", "3", "4−1=3."),
    numeric("Обратная матрица diag(2,4).", "0.5;0|0;0.25", "Обратные диагональные элементы."),
    numeric("Размер A(3×2) B(2×5)?", "3;5", "Три строки, пять столбцов."),
    choice("Что вычисляет NumPy A * B для одинаковой формы?", "Поэлементное произведение", ["Матричное произведение","Обратную матрицу"], "Матрицы перемножают через @."),
  ]),
  "linear-systems": detail("linear-systems",["Решать системы и определять ранг","Работать с проекциями и QR","Понимать МНК и численную устойчивость"],[{"label":"MIT 18.06 — Linear Algebra","href":"https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/"},{"label":"Mathematics for Machine Learning — Deisenroth, Faisal, Ong","href":"https://mml-book.github.io/book/mml-book.pdf"},{"label":"NumPy — Linear algebra reference","href":"https://numpy.org/doc/stable/reference/routines.linalg.html"}],[
    numeric("Реши 2x+y=5, x−y=1. Вектор (x,y).", "2;1", "Сумма 3x=6, y=1."),
    numeric("Ранг [[1,2],[2,4]]?", "1", "Вторая строка пропорциональна первой."),
    numeric("Размерность ядра матрицы 3×5 ранга 2?", "3", "Rank + nullity = число столбцов, 5."),
    numeric("МНК intercept-only для y=[1,4,7]?", "4", "Минимизатор суммы квадратов — среднее."),
    numeric("Норма остатка при проекции (3,4) на ось x?", "4", "Остаток (0,4)."),
    choice("Что используют вместо явной inverse(A) @ b?", "solve(A,b)", ["A*b","det(A)*b"], "Прямое решение системы избегает лишних вычислений."),
  ]),
  "linear-advanced": detail("linear-advanced",["Вычислять собственные значения","Различать PSD/PD и saddle","Понимать condition number"],[{"label":"MIT 18.06 — Linear Algebra","href":"https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/"},{"label":"Mathematics for Machine Learning — Deisenroth, Faisal, Ong","href":"https://mml-book.github.io/book/mml-book.pdf"},{"label":"Boyd, Vandenberghe — Convex Optimization","href":"https://web.stanford.edu/~boyd/cvxbook/"}],[
    numeric("Eigenvalues [[2,1],[1,2]] в порядке возрастания?", "1;3", "det(A−λI)=(2−λ)²−1."),
    numeric("x=(1,2), A=diag(2,3). xᵀAx?", "14", "2·1²+3·2²=14."),
    numeric("Condition number PD diag(1,100)?", "100", "λmax/λmin=100."),
    numeric("Спектральный радиус diag(-4,2)?", "4", "max(|−4|,|2|)=4."),
    numeric("det диагональной матрицы с λ=(2,3,4)?", "24", "Произведение собственных значений."),
    choice("Матрица diag(1,0) является?", "PSD, но не PD", ["PD","Indefinite"], "Нулевое направление даёт q=0."),
  ]),
  "svd-pca": detail("svd-pca",["Интерпретировать сингулярные числа и SVD","Рассчитывать rank-r error и PCA scores","Различать PCA и TruncatedSVD"],[{"label":"Mathematics for Machine Learning — Deisenroth, Faisal, Ong","href":"https://mml-book.github.io/book/mml-book.pdf"},{"label":"NumPy — Linear algebra reference","href":"https://numpy.org/doc/stable/reference/routines.linalg.html"}],[
    numeric("Frobenius норма при σ=(3,4)?", "5", "√(9+16)."),
    numeric("Rank-1 Frobenius error при σ=(5,3,1)?", "sqrt(10)", "Остаток √(3²+1²)."),
    numeric("Если λ covariance =(9,1), explained variance ratio первого направления?", "0.9", "9/(9+1)."),
    numeric("n=5, σ₁=4. Sample explained variance?", "4", "4²/(5−1)=4."),
    numeric("Псевдообратная diag(2,0) в строках.", "0.5;0|0;0", "Нулевое сингулярное значение остаётся нулём."),
    choice("Уникален ли знак PCA-компоненты?", "Нет", ["Да","Только для 1D"], "Оба направления v и −v описывают то же пространство."),
  ]),
  "limits": detail("limits",["Понимать пределы, сходимость и непрерывность","Различать сходящиеся и расходящиеся ряды","Использовать локальные асимптотики"],[{"label":"MIT 18.01SC — Single Variable Calculus","href":"https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/"},{"label":"Mathematics for Machine Learning — Deisenroth, Faisal, Ong","href":"https://mml-book.github.io/book/mml-book.pdf"}],[
    numeric("lim n→∞ 1/n?", "0", "Для любого ε>0 достаточно n>1/ε."),
    numeric("lim x→1 (x²−1)/(x−1)?", "2", "Сокращаем x−1 при x≠1."),
    numeric("Сумма бесконечного ряда 1+1/3+1/9+...?", "1.5", "1/(1−1/3)=3/2."),
    numeric("lim h→0 (exp(h)−1)/h?", "1", "Производная exp в нуле."),
    numeric("lim x→0 sin(x)/x в радианах?", "1", "Замечательный предел."),
    choice("Сходится ли гармонический ряд Σ1/n?", "Нет", ["Да к 1","Да к 0"], "Члены стремятся к нулю, но частичные суммы расходятся."),
  ]),
  "calculus": detail("calculus",["Дифференцировать основные функции","Использовать chain rule и Taylor","Проверять характер стационарной точки"],[{"label":"MIT 18.01SC — Single Variable Calculus","href":"https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/"},{"label":"Mathematics for Machine Learning — Deisenroth, Faisal, Ong","href":"https://mml-book.github.io/book/mml-book.pdf"}],[
    numeric("f(x)=x³−2x. f′(2)?", "10", "3·4−2=10."),
    numeric("f(x)=ln(1+x²). f′(1)?", "1", "2/(1+1)=1."),
    numeric("У sigmoid в точке z=0 производная?", "0.25", "0.5·0.5=0.25."),
    numeric("F(x)=2x²+3x+1. f″?", "4", "Первая производная 4x+3."),
    numeric("Линейное приближение sqrt(4+h) при h=0.4?", "2.1", "sqrt(4)=2, производная=1/4, приближение 2+0.1."),
    choice("У x³ в x=0 какая стационарная точка?", "Не экстремум", ["Минимум","Максимум"], "Функция проходит через ноль монотонно."),
  ]),
  "integrals": detail("integrals",["Вычислять основные интегралы","Связывать плотность и вероятность","Применять численные квадратуры"],[{"label":"MIT 18.01SC — Single Variable Calculus","href":"https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/"},{"label":"MIT 6.041SC — Probabilistic Systems Analysis","href":"https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/"}],[
    numeric("Интеграл x² от 0 до 3?", "9", "[x³/3]₀³=9."),
    numeric("Интеграл 2x·exp(x²) от 0 до 1?", "e-1", "Замена u=x²."),
    numeric("Интеграл 1/x² от 1 до ∞?", "1", "[−1/x]₁^∞=1."),
    numeric("Uniform(0,4), P(1≤X≤3)?", "0.5", "Длина интервала 2 / длина 4."),
    numeric("Trapezoid одной панелью для f(x)=x² на [0,2]?", "4", "(2−0)(0+4)/2=4."),
    choice("Может плотность вероятности быть больше 1?", "Да", ["Нет никогда","Только дискретная"], "Ограничение на интеграл, не на точечную density."),
  ]),
  "multivariate": detail("multivariate",["Вычислять градиент, Якобиан и Гессиан","Применять chain rule","Связывать градиент с linreg"],[{"label":"MIT 18.02SC — Multivariable Calculus","href":"https://ocw.mit.edu/courses/18-02sc-multivariable-calculus-fall-2010/"},{"label":"Mathematics for Machine Learning — Deisenroth, Faisal, Ong","href":"https://mml-book.github.io/book/mml-book.pdf"}],[
    numeric("f(x,y)=x²+3xy+y². ∇f(1,2)?", "8;7", "(2x+3y,3x+2y)."),
    numeric("F(x,y)=(xy,x²+y). Якобиан при (2,3)?", "3;2|4;1", "Строки: ∇F₁ и ∇F₂."),
    numeric("Hessian f(x,y)=x²+3xy+y²?", "2;3|3;2", "Вторые и смешанные производные."),
    numeric("∇f=(3,4), u=(0,1). D_u f?", "4", "Скалярное произведение."),
    numeric("MSE для X=[2], y=[1], w=1. Градиент?", "4", "2·2·(2−1)=4."),
    choice("Hessian diag(2,−2) в стационарной точке означает?", "Седло", ["Минимум","Максимум"], "Есть направления положительной и отрицательной кривизны."),
  ]),
  "optimization": detail("optimization",["Понимать convexity, stationarity и ограничения","Решать простые квадратичные задачи","Применять L1/L2"],[{"label":"Boyd, Vandenberghe — Convex Optimization","href":"https://web.stanford.edu/~boyd/cvxbook/"},{"label":"Mathematics for Machine Learning — Deisenroth, Faisal, Ong","href":"https://mml-book.github.io/book/mml-book.pdf"}],[
    numeric("Минимизируй (w−3)² по w∈R.", "3", "Производная 2(w−3)=0."),
    numeric("Min x²+y² при x+y=1. Вектор решения.", "0.5;0.5", "Множитель Лагранжа даёт x=y."),
    numeric("Soft threshold z=−3, τ=1?", "-2", "−max(3−1,0)."),
    numeric("Градиент λw² при λ=3,w=2?", "12", "2λw=12."),
    numeric("Для Hessian PD diag(2,5) коэффициент сильной выпуклости μ?", "2", "Минимальное eigenvalue."),
    choice("Любой локальный минимум выпуклой функции на выпуклой области?", "Глобальный", ["Только если Hessian PD","Всегда седло"], "Определение выпуклости исключает не глобальный локальный минимум."),
  ]),
  "numerical-optimization": detail("numerical-optimization",["Объяснять GD, SGD, Adam и Newton","Выбирать шаг и критерии сходимости","Проверять numerical gradient"],[{"label":"Boyd, Vandenberghe — Convex Optimization","href":"https://web.stanford.edu/~boyd/cvxbook/"},{"label":"Kingma, Ba — Adam","href":"https://arxiv.org/abs/1412.6980"},{"label":"Mathematics for Machine Learning — Deisenroth, Faisal, Ong","href":"https://mml-book.github.io/book/mml-book.pdf"}],[
    numeric("L(w)=w², w=3, η=0.1. w после одного шага?", "2.4", "3−.1·6=2.4."),
    numeric("L(w)=w², w=3, η=0.5. w после шага?", "0", "3−.5·6=0."),
    numeric("Для квадратичной H diag(1,8) верхняя граница стабильного fixed GD η (строго меньше)?", "0.25", "2/λmax=2/8."),
    numeric("Adam t=1, g=2, m₀=0, β₁=.9. Bias-corrected m̂₁?", "2", "m=.2, делим на .1."),
    numeric("Newton step для f(w)=w²−4w, w=5. Новое w?", "2", "5−(10−4)/2=2."),
    choice("Почему слишком малый h ухудшает finite differences?", "Cancellation и округление", ["Градиент всегда 0","Функция становится convex"], "Разность близких float теряет значащие цифры."),
  ]),
  "probability": detail("probability",["Считать условия, Bayesian posterior и odds","Различать независимость и несовместность","Учитывать base-rate effect"],[{"label":"MIT 6.041SC — Probabilistic Systems Analysis","href":"https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/"},{"label":"MIT 6.042J — Mathematics for Computer Science","href":"https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/"}],[
    numeric("P(A)=0.4,P(B)=0.5,P(A∩B)=0.2. P(A∪B)?", "0.7", "0.4+0.5−0.2."),
    numeric("P(A∩B)=0.12,P(B)=0.3. P(A|B)?", "0.4", "0.12/.3."),
    numeric("Prior=0.1, sensitivity=.8,FPR=.2. P(fraud|alert)?", "4/13", "0.08/(0.08+0.18)=4/13."),
    numeric("Вероятность хотя бы одного орла за 3 независимых честных броска?", "0.875", "1−(1/2)^3."),
    numeric("Если p=.2, odds?", "0.25", "p/(1−p)."),
    choice("Два взаимоисключающих события с положительными вероятностями независимы?", "Нет", ["Да","Только при равных шансах"], "P(A∩B)=0, но произведение >0."),
  ]),
  "distributions": detail("distributions",["Различать PMF, PDF, CDF и моменты","Выбирать типовые распределения","Считать вероятности и интервалы"],[{"label":"MIT 6.041SC — Probabilistic Systems Analysis","href":"https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/"},{"label":"SciPy — Statistical functions","href":"https://docs.scipy.org/doc/scipy/reference/stats.html"}],[
    numeric("Bernoulli(p=.2): variance?", "0.16", "p(1−p)=.16."),
    numeric("Binomial(n=10,p=.3): ожидание?", "3", "np=3."),
    numeric("Poisson(λ=2): P(X=0)?", "exp(-2)", "e^(−2)·2^0/0!."),
    numeric("Exponential(rate=0.5): E[X]?", "2", "1/rate=2."),
    numeric("Normal μ=10,σ=2. Z для X=14?", "2", "(14−10)/2=2."),
    choice("Какова вероятность ровно X=1 для непрерывной плотности?", "0", ["f(1)","1"], "Точечный интервал имеет нулевую меру."),
  ]),
  "joint-distributions": detail("joint-distributions",["Вычислять marginal/conditional probabilities","Работать с covariance и correlation","Понимать преобразования случайных величин"],[{"label":"MIT 6.041SC — Probabilistic Systems Analysis","href":"https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/"},{"label":"Mathematics for Machine Learning — Deisenroth, Faisal, Ong","href":"https://mml-book.github.io/book/mml-book.pdf"}],[
    numeric("Var(X)=4,Var(Y)=9,Cov(X,Y)=−2. Var(X+Y)?", "9", "4+9+2·(−2)=9."),
    numeric("σX=2,σY=3,Cov=3. Correlation?", "0.5", "3/(2·3)=0.5."),
    numeric("Если Var(X)=4, Var(3X+10)?", "36", "3²·4."),
    numeric("P(X=1,Y=1)=.2, P(X=1)=.5. P(Y=1|X=1)?", "0.4", "0.2/0.5."),
    numeric("E[X]=2,E[Y]=7. E[3X−Y]?", "-1", "6−7=−1."),
    choice("Следует ли независимость из нулевой ковариации?", "Нет в общем случае", ["Всегда да","Только для любых positive variables"], "Например X симметричен и Y=X²."),
  ]),
  "limit-theorems": detail("limit-theorems",["Различать ЗБЧ, ЦПТ и типы сходимости","Считать SE и концентрационные оценки","Оценивать Monte Carlo error"],[{"label":"MIT 6.041SC — Probabilistic Systems Analysis","href":"https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/"},{"label":"SciPy — Statistical functions","href":"https://docs.scipy.org/doc/scipy/reference/stats.html"}],[
    numeric("σ=12,n=36, SE среднего?", "2", "12/√36=2."),
    numeric("Во сколько увеличить n, чтобы SE снизилась в 3 раза?", "9", "SE∝1/√n."),
    numeric("Var(X)=4,n=100. Chebyshev bound для |mean−μ|≥1?", "0.04", "4/(100·1²)."),
    numeric("Monte Carlo p=.5,n=400. SE выборочной доли?", "0.025", "√(.5·.5/400)=.025."),
    numeric("μ=5,σ=4,n=16. Var среднего?", "1", "16/16=1."),
    choice("Говорит ли ЦПТ, что исходные наблюдения становятся нормальными?", "Нет, речь о стандартизированной сумме/среднем", ["Да","Только для Bernoulli всегда меняются данные"], "CLT относится к распределению статистики."),
  ]),
  "information": detail("information",["Вычислять entropy, cross entropy и KL","Понимать log-loss и mutual information","Работать с устойчивыми вычислениями"],[{"label":"MIT 6.441 — Information Theory","href":"https://ocw.mit.edu/courses/6-441-information-theory-spring-2016/"},{"label":"Mathematics for Machine Learning — Deisenroth, Faisal, Ong","href":"https://mml-book.github.io/book/mml-book.pdf"}],[
    numeric("Энтропия uniform по 4 классам в битах?", "2", "log₂ 4=2."),
    numeric("Binary log-loss при y=1,p=0.5 (nats)?", "ln(2)", "−ln(.5)=ln2."),
    numeric("KL(P||P) для любого допустимого distribution?", "0", "Каждое log(p_i/p_i)=0."),
    numeric("Perplexity при mean NLL=ln(8)?", "8", "exp(ln8)=8."),
    numeric("H(Y)=2 бита, H(Y|X)=0.5 бита. MI?", "1.5", "H(Y)−H(Y|X)."),
    choice("KL divergence симметрична?", "Нет", ["Да","Всегда только для 3 классов"], "P и Q играют разные роли."),
  ]),
};
