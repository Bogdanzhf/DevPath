"""Shared SQLite executor for DevPath's browser and CPython exercise checks."""

import json
import math
import re
import sqlite3


def result_of(cursor):
    columns = [column[0] for column in cursor.description or ()]
    rows = cursor.fetchmany(5001) if cursor.description else []
    if len(rows) > 5000:
        raise ValueError(
            "Результат превышает 5000 строк. Ограничь запрос для тренировки."
        )
    return {"columns": columns, "rows": [list(row) for row in rows]}


def same_rows(actual, expected):
    if len(actual) != len(expected):
        return False
    for row, wanted in zip(actual, expected):
        if len(row) != len(wanted):
            return False
        for value, target in zip(row, wanted):
            if isinstance(value, (int, float)) and isinstance(target, (int, float)):
                if isinstance(value, int) and isinstance(target, int):
                    if value != target:
                        return False
                elif not math.isclose(value, target, rel_tol=1e-9, abs_tol=1e-8):
                    return False
            elif value != target:
                return False
    return True


def encode_response(response):
    result = response.get("result")
    if result:

        def display_value(value):
            if isinstance(value, bytes):
                return "X'" + value.hex() + "'"
            if isinstance(value, int) and abs(value) > 2**53 - 1:
                return str(value)
            if isinstance(value, float) and not math.isfinite(value):
                return str(value)
            return value

        result["rows"] = [
            [display_value(value) for value in row] for row in result["rows"]
        ]
    return json.dumps(response, allow_nan=False)


def check_database(conn, checks):
    for index, check in enumerate(checks, 1):
        if check.get("error") == "IntegrityError":
            conn.execute("SAVEPOINT devpath_check")
            rejected = False
            try:
                conn.execute(check["query"])
            except sqlite3.IntegrityError:
                rejected = True
            finally:
                conn.execute("ROLLBACK TO devpath_check")
                conn.execute("RELEASE devpath_check")
            if not rejected:
                return (
                    f"Проверка ограничения №{index}: недопустимая запись не отклонена."
                )
        else:
            actual = result_of(conn.execute(check["query"]))["rows"]
            if not same_rows(actual, check["expected"]):
                return f"Проверка состояния БД №{index}: результат не совпадает с ожидаемым."
    return None


def execute_sql(code, schema, mode="query", tests=None, preview=None, variants=None):
    # Legacy exercises stored a single expected result set as a JSON list.
    if isinstance(tests, list):
        cases = [{"expected": tests}]
    elif tests is None:
        cases = [{}]
    else:
        cases = tests["cases"]
    public_result = None
    for index, case in enumerate(cases, 1):
        conn = sqlite3.connect(":memory:")
        try:
            conn.executescript(schema)
            if case.get("variant"):
                conn.executescript(variants[case["variant"]])
            if case.get("setup"):
                conn.executescript(case["setup"])
            if mode == "query":
                conn.execute("PRAGMA query_only=ON")
                current = result_of(conn.execute(code))
            else:
                statements = []
                before = conn.total_changes
                conn.set_trace_callback(statements.append)
                conn.executescript(code)
                conn.set_trace_callback(None)
                if conn.in_transaction:
                    return {
                        "ok": False,
                        "result": public_result,
                        "message": "Транзакция осталась открытой. Заверши её COMMIT или ROLLBACK.",
                    }
                # Script tasks verify mutated state, not the last statement's return value.
                cursor = conn.execute(
                    preview
                    or "SELECT name, type FROM sqlite_master WHERE type IN ('table','view','index') AND name NOT LIKE 'sqlite_%' ORDER BY type,name"
                )
                current = result_of(cursor)
            if index == 1:
                public_result = current
            if tests is not None:
                if mode == "query" and not same_rows(current["rows"], case["expected"]):
                    return {
                        "ok": False,
                        "result": public_result,
                        "message": f"Набор данных №{index}: строки результата отличаются от ожидаемых. Проверь фильтры, порядок, NULL и дубликаты.",
                    }
                if mode == "script":
                    requirements = tests if isinstance(tests, dict) else {}
                    normalized = [
                        re.sub(
                            r"\s+",
                            " ",
                            re.sub(
                                r"(?ms)^\s*(?:--[^\n]*\n|/\*.*?\*/)\s*", "", statement
                            ),
                        )
                        .strip()
                        .upper()
                        for statement in statements
                    ]
                    for command in requirements.get("requireCommands", []):
                        if not any(
                            re.match(r"^" + re.escape(command) + r"\b", statement)
                            for statement in normalized
                        ):
                            return {
                                "ok": False,
                                "result": public_result,
                                "message": f"Выполни команду {command} в скрипте.",
                            }
                    if conn.total_changes - before < requirements.get("minChanges", 0):
                        return {
                            "ok": False,
                            "result": public_result,
                            "message": "Скрипт должен выполнить требуемые изменения, включая те, которые затем откатываются.",
                        }
                    error = check_database(conn, case["checks"])
                    if error:
                        return {
                            "ok": False,
                            "result": public_result,
                            "message": f"Набор данных №{index}: {error}",
                        }
        except (sqlite3.Error, ValueError) as error:
            return {
                "ok": False,
                "result": public_result,
                "message": f"Набор данных №{index}: ошибка SQLite — {error}",
            }
        finally:
            conn.close()
    message = (
        f"Все проверки пройдены. Наборов данных: {len(cases)}."
        if tests is not None
        else "Запрос выполнен. База для следующего запуска будет восстановлена."
    )
    return {"ok": True, "result": public_result, "message": message}


if __name__ == "__main__":
    import sys

    request = json.load(sys.stdin.buffer)
    response = execute_sql(**request)
    print(encode_response(response))
    sys.exit(0 if response["ok"] else 1)
