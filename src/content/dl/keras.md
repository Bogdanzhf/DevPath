## Какие роли у библиотек
Keras 3 описывает слои, граф модели и стандартный цикл обучения. Вычислительная платформа выполняет операции и дифференцирует их. В этой главе локальные примеры используют PyTorch. Значение KERAS_BACKEND задают до первого импорта keras в новом процессе.

TensorFlow предлагает собственные тензоры, tf.data для входного потока и GradientTape для дифференцирования. При переносе Keras-модели проверь пользовательские операции. Функции keras.ops помогают сохранить переносимость. Прямой вызов torch в собственном слое привяжет его к выбранной реализации.

## От спецификации к графу
У объявления два числовых признака и один признак качества текста. Для последовательной цепочки достаточно Sequential. При нескольких входах удобен функциональный API. Input описывает форму одного объекта без оси пакета. Конкатенация по последней оси сохраняет число строк.

~~~python-dl
import os
os.environ["KERAS_BACKEND"] = "torch"
import keras
import numpy as np
keras.utils.set_random_seed(12)
x = keras.Input(shape=(2,), name="numbers")
text = keras.Input(shape=(1,), name="text")
features = keras.layers.Concatenate()([x, text])
logits = keras.layers.Dense(2)(features)
model = keras.Model([x, text], logits)
model.compile(optimizer="adam",
              loss=keras.losses.SparseCategoricalCrossentropy(from_logits=True))
a = np.array([[1, 0], [0, 1], [1, 1]], dtype="float32")
b = np.array([[0], [1], [1]], dtype="float32")
model.fit([a, b], np.array([0, 1, 1]), epochs=2, verbose=0)
print(model.count_params(), model.predict([a, b], verbose=0).shape)
~~~

Здесь 3 × 2 веса и 2 смещения. Выход имеет форму (3, 2). Для одной строки сохрани обе оси каждого входа.

## Выбор функции потерь
Для целочисленной метки категории используй SparseCategoricalCrossentropy. Для распределения по классам подойдёт CategoricalCrossentropy. Последний линейный слой возвращает логиты, поэтому from_logits=True. Если выход уже нормирован через softmax, установи False.

~~~python
import numpy as np
a = np.array([[1., 3.], [2., 2.]])
ids = np.array([1, 0])
one_hot = np.eye(2)[ids]
print(a[np.arange(2), ids], (one_hot * a).sum(axis=1))
~~~

Для точных меток выбор компоненты и умножение на единичный вектор эквивалентны. Для сглаженных меток вклад распределяется между несколькими классами.

## Ручной шаг TensorFlow
Вызов модели с training=True и вычисление потери должны попасть внутрь GradientTape. После выхода получи градиенты по trainable_variables и передай пары градиент–переменная оптимизатору. Если преобразовать промежуточный результат в NumPy, градиентный путь оборвётся. Для обычного тензора, по которому нужна производная, явно вызови tape.watch.

Концептуальная схема для отдельной среды TensorFlow

~~~text
with tf.GradientTape() as tape:
    logits = model(x, training=True)
    loss = loss_fn(y, logits)
    if model.losses:
        loss += tf.add_n(model.losses)
grads = tape.gradient(loss, model.trainable_variables)
optimizer.apply_gradients(zip(grads, model.trainable_variables))
~~~

Регуляризаторы слоёв добавляют слагаемые в model.losses. В ручном цикле их легко пропустить. Локальная среда главы не устанавливает TensorFlow.

## Управление экспериментом
Передавай явно сформированную валидацию при разбиении по времени или продавцу. Для EarlyStopping укажи наблюдаемую метрику, направление улучшения и patience. Если нужна лучшая версия, включи restore_best_weights или загрузи соответствующую контрольную точку. История fit даёт результаты по эпохам, но финальное качество оцени на отдельном тесте.

## Как сопоставить реализации
У Dense ядро хранится в форме (входы, выходы), у Linear — (выходы, входы). При ручном переносе транспонируй веса и проверь смещение. Зафиксируй один пакет без случайных преобразований. Сначала сравни логиты при одинаковых весах, затем потери, градиенты и один шаг простого SGD. Разные начальные веса и настройки оптимизатора затрудняют диагностику.
