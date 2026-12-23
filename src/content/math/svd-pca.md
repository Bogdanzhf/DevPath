## SVD произвольной матрицы

Любая вещественная A размера m×n имеет сингулярное разложение

$$
A=U\Sigma V^T.
$$

U и V ортогональны в полном разложении, Σ прямоугольная диагональная, сингулярные числа неотрицательны и сортируются по убыванию. В reduced SVD при k=min(m,n) U имеет m×k, s длины k, Vᵀ k×n. SVD применимо и к прямоугольным, и к вырожденным матрицам. $\sigma_i^2$ — ненулевые eigenvalues AᵀA; v_i — правые сингулярные направления.

~~~python
import numpy as np
A = np.array([[3., 0.], [0., 4.], [0., 0.]])
U, s, Vt = np.linalg.svd(A, full_matrices=False)
print(U.shape, s, Vt.shape)
print(np.allclose((U * s) @ Vt, A))
~~~

## Ранг, нормы и низкоранговая аппроксимация

Точный ранг — число положительных σ, численный зависит от threshold. Spectral norm = σmax, Frobenius norm = $\sqrt{\sum_i\sigma_i^2}$. Теорема Эккарта—Янга: усечённый SVD $A_r=\sum_{i=1}^r\sigma_i u_i v_i^T$ минимизирует Frobenius error среди матриц ранга ≤r. Ошибка $\sqrt{\sum_{i>r}\sigma_i^2}$. В spectral norm ошибка σ_(r+1). Например σ=(5,3,1), rank-1 error sqrt(10).

## Псевдообратная и МНК

Moore–Penrose псевдообратная $A^+=V\Sigma^+U^T$, где положительные σ заменяются обратными, нулевые — нулями. Для вырожденной системы $A^+b$ — minimum-norm least squares. При почти нулевых σ обратные величины усиливают шум, поэтому численные функции используют rcond/допуск, а регуляризация стабилизирует решение.

## PCA: центрирование и направления максимальной дисперсии

Пусть X формы n×d, центрированная $X_c=X-\bar X$. Выборочное covariance $C=X_c^TX_c/(n-1)$ при n≥2. PCA выбирает orthonormal directions максимальной дисперсии. Если $X_c=U\Sigma V^T$, главные направления — строки Vᵀ, explained variance $\sigma_i^2/(n-1)$. Scores $Z=X_c V_r=U_r\Sigma_r$. Реконструкция $ZV_r^T+\bar X$.

~~~python
import numpy as np
X = np.array([[1., 1.], [2., 2.], [3., 3.]])
center = X.mean(axis=0)
U, s, Vt = np.linalg.svd(X - center, full_matrices=False)
Z = (X - center) @ Vt[:1].T
print(s**2 / (len(X) - 1), np.allclose(Z @ Vt[:1] + center, X))
~~~

## Explained variance и выбор числа компонент

Доля компоненты $\lambda_i/\sum_j\lambda_j$ при положительной полной дисперсии. Если все данные одинаковы, доли неопределены. Выбирают минимальное r, покрывающее целевую cumulative explained variance, или по downstream metric на validation. PCA меняет линейную систему координат, не использует target и не гарантирует сохранение predictive signal. Знак каждой компоненты произволен; сравнивай подпространство или абсолютный dot, а не знак вектора.

## Подводные камни и применение

PCA чувствителен к масштабу, выбросам и изменению распределения. Fit center/scale/components только на train, на test — transform. Для разреженных данных TruncatedSVD не центрирует обычным способом, поэтому его результат не равен стандартной PCA на исходной матрице. SVD используется в low-rank approximation, latent factors для рекомендаций, компрессии и диагностике зависимых признаков.
