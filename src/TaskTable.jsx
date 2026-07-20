import { useState, useEffect, useMemo } from "react";
import "./TaskTable.css";

const parse1CDate = (str) => {
  if (!str) return null;
  const [datePart, timePart] = str.split(" ");
  const [day, month, year] = datePart.split(".");
  const [hours, minutes, seconds] = timePart.split(":");
  return new Date(
    Number(year), Number(month) - 1, Number(day),
    Number(hours), Number(minutes), Number(seconds)
  );
};

const TaskTable = () => {
  const [data, setData] = useState([]);
  const [contextMenu, setContextMenu] = useState(null); // null = скрыто, { x, y } = показать меню
  const [selectedRow, setSelectedRow] = useState(null);
  const [activeRow, setActiveRow] = useState(null); //выделение для строк при принятии
  const [openMenuId, setOpenMenuId] = useState(null);
  const [now, setNow] = useState(new Date());
  const [employeeOffsetMs, setEmployeeOffsetMs] = useState(0);

  const [menuPosition, setMenuPosition] = useState({
    openUp: false
  });

  const specialDescriptionTypes = [
    "продажа безлимита",
    "продление",
  ];

  const hasSpecialDescription = (task) => {
    const type = (task.type || "").toLowerCase();
    return specialDescriptionTypes.some((t) => type.includes(t));
  };

  const getEmployeeNow = () =>
    new Date(Date.now() + employeeOffsetMs);

  // Загрузка задач с сервера 1С
  const fetchTasks = () => {
    window.V8Proxy.fetch("GetTasks").then((result) => {
      const response = result.json();

      const employeeDate = parse1CDate(response.employeeNow);

      if (employeeDate) {
        setEmployeeOffsetMs(
          employeeDate.getTime() - Date.now()
        );
      }

      setData(response.tasks || []);
    });
  };

  const getTaskDate = (rawTime) => {
    if (!rawTime) return null;

    const [datePart, timePart] = rawTime.split(" ");
    const [day, month, year] = datePart.split(".");
    const [hours, minutes, seconds] = timePart.split(":");

    return new Date(year, month - 1, day, hours, minutes, seconds);
  };

  const isSoonTask = (task, now) => {
    if (hasSpecialDescription(task)) {
      return false;
    }

    const date = getTaskDate(task.rawTime);
    if (!date) return false;

    const diffMs = date - now;

    return diffMs <= 15 * 60 * 1000;
  };

  const sortedData = useMemo(() => {
    return [...data].sort((a, b) => {
      const getPriority = (task) => {
        const type = (task.type || "").toLowerCase();

        if (type.includes("входящий")) return -1;
        if (type.includes("пропущенный")) return 0;
        if (type.includes("жалоба")) return 1;
        if (isSoonTask(task, now)) return 2;

        return 3;
      };

      const priorityA = getPriority(a);
      const priorityB = getPriority(b);

      // сначала по приоритету
      if (priorityA !== priorityB) {
        return priorityA - priorityB;
      }

      const dateA = getTaskDate(a.rawTime);
      const dateB = getTaskDate(b.rawTime);

      // для срочных задач — ближайшее время сверху
      if (priorityA === 2) {
        return (dateA?.getTime() || 0) - (dateB?.getTime() || 0);
      }

      return 0;
    });
  }, [data, now]);

  useEffect(() => {
    const update = () => {
      setNow(getEmployeeNow());
    };

    update();

    const timer = setInterval(update, 1000);

    return () => clearInterval(timer);
  }, [employeeOffsetMs]);

  // Загружаем задачи при первом открытии формы
  useEffect(() => {
    fetchTasks();
  }, []);

  useEffect(() => {
    const handleContextMenu = (e) => {
      e.preventDefault();
      setContextMenu({ x: e.clientX, y: e.clientY });
    };

    document.addEventListener("contextmenu", handleContextMenu);
    return () => document.removeEventListener("contextmenu", handleContextMenu);
  }, []);

  // Закрываем контекстное меню при клике в любом месте страницы
  useEffect(() => {
    const handleClick = () => {
      setContextMenu(null);
      setOpenMenuId(null); // закрываем бургер тоже
    };
    window.addEventListener("click", handleClick);
    return () => window.removeEventListener("click", handleClick);
  }, []);
  // Слушаем для обновления задач
  useEffect(() => {
    const inbox = document.getElementById("V8WebAppInboxForwarder");
    if (!inbox) return;

    const observer = new MutationObserver(() => {
      const eventName = inbox.getAttribute("eventname");

      switch (eventName) {
        case "UpdateTask":
          fetchTasks();
          break;

        case "IncomingCall":
          fetchIncomingCall();
          break;
      }
    });

    observer.observe(inbox, { attributes: true });
    return () => observer.disconnect();
  }, []);

  // Действие с промисом
  const doAction = (action, id) => {
    setActiveRow(id);
    return window.V8Proxy.fetch("TaskAction", { action, id })
      .then((res) => {
        setActiveRow(null);
        return res;
      });
  };

  const formatPhoneNumber = (phone) => {
    if (!phone) return "";

    const cleaned = String(phone).replace(/\D/g, ""); // Оставляем только цифры

    // Если цифр ровно 11
    if (cleaned.length === 11) {
      // Меняем первую цифру (7 или 8) строго на "8"
      const normalized = "8" + cleaned.substring(1);
      // Форматируем маску:
      return normalized.replace(/^(\d)(\d{3})(\d{3})(\d{2})(\d{2})$/, "$1 $2 $3-$4-$5");
    }

    // Если номер неполный или международный (длина не 11), возвращаем как есть
    return cleaned;
  };

  const formatDateTime = (date) => {
    const pad = (n) => String(n).padStart(2, "0");

    return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  const formatTime = (date) => {
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  const pluralDays = (days) => {
    const n = Math.abs(days);

    if (n % 100 >= 11 && n % 100 <= 14) {
      return "дней";
    }

    switch (n % 10) {
      case 1:
        return "день";
      case 2:
      case 3:
      case 4:
        return "дня";
      default:
        return "дней";
    }
  };

  const formatRelativeTime = (rawTime, now, type) => {
    if (!rawTime) return null;

    // Парсим "dd.mm.yyyy hh:mm:ss"
    const [datePart, timePart] = rawTime.split(" ");
    const [day, month, year] = datePart.split(".");
    const [hours, minutes, seconds] = timePart.split(":");
    const date = new Date(year, month - 1, day, hours, minutes, seconds);
    const lowerType = (type || "").toLowerCase();
    const isAgreement = lowerType.includes("договоренность");
    const isSpecialDescription = specialDescriptionTypes.some((t) =>
      lowerType.includes(t)
    );

    if (isSpecialDescription) {
      const msPerDay = 24 * 60 * 60 * 1000;
      const diffDays = Math.ceil((date - now) / msPerDay);

      if (diffDays > 1) {
        return `Осталось ${diffDays} ${pluralDays(diffDays)}`;
      }

      if (diffDays === 1) {
        return "Остался 1 день";
      }

      if (diffDays === 0) {
        return "Последний день";
      }

      const overdue = Math.abs(diffDays);
      return `Просрочено на ${overdue} ${pluralDays(overdue)}`;
    }

    const diffMs = now - date;
    // Будущее время
    if (diffMs < 0) {
      return formatTime(date);
    }

    const timeText = formatTime(date);

    if (isAgreement && date.toDateString() === now.toDateString()) {
      return timeText;
    }
    if (!isAgreement) {

      const diffMin = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);

      if (diffMin < 1) return "только что";
      if (diffMin < 60) return `${diffMin} мин. назад`;
      if (diffHours < 24) return `${diffHours} ч. назад`;
    }

    // Вчера
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);

    if (date.toDateString() === yesterday.toDateString()) {
      return isAgreement
        ? `вчера ${timeText}`
        : "вчера";
    }

    // До недели
    if (diffMs < 7 * 24 * 3600000) {
      const days = [
        "воскресенье",
        "понедельник",
        "вторник",
        "среда",
        "четверг",
        "пятница",
        "суббота",
      ];

      return isAgreement
        ? `${days[date.getDay()]} ${timeText}`
        : days[date.getDay()];
    }

    // Старше недели
    return formatDateTime(date);
  };

  const fetchIncomingCall = () => {

    window.V8Proxy.fetch("IncomingCall").then((result) => {

      const task = result.json();


      updateIncomingCall(task);
    });
  };
  const updateIncomingCall = (task) => {

    setData((prev) => {

      const tasks = prev.filter((t) => t.id !== -1);

      if (!task) {
        return tasks;
      }

      const newTasks = [task, ...tasks];

      return newTasks;
    });

  };

  return (
    <div
      className="task-table-wrapper"
    //onContextMenu={handleContextMenu}
    >
      {/* <div className="task-table-title">Список моих задач</div> */}

      <table>
        <thead>
        </thead>
        <tbody>
          {sortedData.map((e) => {
            const isIncoming = (e.type || "").toLowerCase().includes("входящий");
            const isCurrentIncoming = isIncoming && e.id === -1;
            return (
              <tr
                className={`
                    ${selectedRow === e.id ? "row-selected" : ""}
                    ${activeRow === e.id ? "row-active" : ""}
                `}
                onClick={() => setSelectedRow(e.id)}
                //onDoubleClick={() => doAction("openTask", e.id)}
                onDoubleClick={() => {
                  doAction("openTask", e.id).then((res) => {
                    const updated = res.json();
                    if (updated) {
                      setData((prev) =>
                        prev.map((row) => {
                          return row.id === updated.id ? { ...row, ...updated } : row;
                        })
                      );
                    }
                  });
                }}
                onMouseDown={(ev) => { if (ev.detail >= 2) ev.preventDefault(); }}
              >
                <td className="col-check">
                  {!isCurrentIncoming && (
                    <input
                      type="checkbox"
                      onChange={(ev) => {
                        const checkbox = ev.target;
                        if (checkbox.checked) {
                          doAction("openAccept", e.id).then((res) => {
                            if (!res.json().accepted) {
                              checkbox.checked = false;
                            } else {
                              checkbox.checked = false;
                            }
                          });
                        }
                      }}
                    />
                  )}
                </td>
                <td className="col-type">
                  <span
                    className="task-type"
                    style={{
                      "--type-color": e.color ? `#${e.color}` : "#999",
                      "--type-bg": e.color ? `#${e.color}1A` : "#99999940"
                    }}
                  >
                    {e.type}
                  </span>
                </td>
                <td className="col-client"
                  onDoubleClick={(ev) => {
                    ev.stopPropagation();
                    doAction("openClient", e.id).then((res) => {
                      const updated = res.json();
                      if (updated && typeof updated === "object" && updated.id !== undefined) {
                        setData((prev) =>
                          prev.map((row) => row.id === updated.id ? { ...row, ...updated } : row)
                        );
                      }
                    });
                  }}>
                  <div className={`line-clamp-1 ${e.client ? "" : "text-empty"}`}>
                    {e.client || "Не указано"}
                  </div>
                </td>
                <td className="col-contact" title={`${formatPhoneNumber(e.phonenumber)} ${e.contact || ""}`.trim()}>
                  {(e.contact || e.phonenumber) ? (
                    <>
                      <div className="line-clamp-1">
                        {formatPhoneNumber(e.phonenumber)}
                        {e.phonenumber && e.contact ? " " : ""}
                        {e.contact}
                      </div>
                      {e.position && (
                        <div className="client-contact line-clamp-1">{e.position}</div>
                      )}
                    </>
                  ) : (
                    <div className="line-clamp-1 text-empty">Не указано</div>
                  )}
                </td>
                <td className="col-desc">
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    {e.showPresent && (
                      <button
                        className="btn-present"
                        title="Передать ответственному"
                        onClick={() => doAction("present", e.id)}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
                          <rect x="4" y="16" width="24" height="14" rx="2" fill="#FFA000" />
                          <rect x="6" y="16" width="3" height="14" fill="#FFB300" />
                          <rect x="11" y="16" width="3" height="14" fill="#FFB300" />
                          <rect x="18" y="16" width="3" height="14" fill="#FFB300" />
                          <rect x="23" y="16" width="3" height="14" fill="#FFB300" />
                          <rect x="14" y="16" width="4" height="14" fill="#C62828" />
                          <rect x="3" y="13" width="26" height="4" rx="1" fill="#FFB300" />
                          <rect x="14" y="13" width="4" height="4" fill="#B71C1C" />
                          <path d="M14 13 C13 9 9 8 9 10 C9 12 12 13 14 13Z" fill="#E53935" />
                          <path d="M14 13 C13 9 11 8 11 10 C11 12 13 13 14 13Z" fill="#C62828" />
                          <path d="M18 13 C19 9 23 8 23 10 C23 12 20 13 18 13Z" fill="#E53935" />
                          <path d="M18 13 C19 9 21 8 21 10 C21 12 19 13 18 13Z" fill="#C62828" />
                          <ellipse cx="16" cy="13" rx="2.3" ry="1.8" fill="#B71C1C" />
                          <ellipse cx="16" cy="13" rx="1.2" ry="1" fill="#C62828" />
                        </svg>
                      </button>
                    )}
                    {hasSpecialDescription(e) ? (
                      <span className="desc-clamp">
                        {e.desc}. {formatRelativeTime(e.rawTime, now, e.type)}
                      </span>
                    ) : (
                      <>
                        {e.rawTime && (
                          <span className="task-time">
                            {formatRelativeTime(e.rawTime, now, e.type)}
                          </span>
                        )}
                        {e.desc && (
                          <span className="desc-clamp">{e.desc}</span>
                        )}
                      </>
                    )}
                  </div>
                </td>
                <td className="col-actions-cell">
                  <div className="col-actions">
                    {!isCurrentIncoming && e.phonenumber && (
                      <button
                        className="btn-call-green"
                        title="Позвонить"
                        onClick={() => doAction("call", e.id)}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 32 32">
                          <circle cx="16" cy="16" r="15" fill="#4caf50" />
                          <g transform="translate(4, 4)">
                            <path fill="white"
                              d="M16.552 22.133c-1.44-.053-5.521-.617-9.795-4.89-4.273-4.274-4.836-8.354-4.89-9.795-.08-2.196 1.602-4.329 3.545-5.162a1.47 1.47 0 0 1 1.445.159c1.6 1.166 2.704 2.93 3.652 4.317a1.504 1.504 0 0 1-.256 1.986l-1.951 1.449a.48.48 0 0 0-.142.616c.442.803 1.228 1.999 2.128 2.899.901.9 2.153 1.738 3.012 2.23a.483.483 0 0 0 .644-.162l1.27-1.933a1.503 1.503 0 0 1 2.056-.332c1.407.974 3.049 2.059 4.251 3.598a1.47 1.47 0 0 1 .189 1.485c-.837 1.953-2.955 3.616-5.158 3.535" />
                          </g>
                        </svg>
                      </button>
                    )}
                    {!isIncoming && (
                      <div className="burger-wrapper">
                        <button
                          className="btn-burger"
                          title="Действия"
                          onClick={(ev) => {
                            ev.stopPropagation();

                            const rect = ev.currentTarget.getBoundingClientRect();
                            const menuHeight = 80; // примерная высота меню
                            const spaceBelow = window.innerHeight - rect.bottom;
                            setMenuPosition({
                              openUp: spaceBelow < menuHeight
                            });

                            setOpenMenuId(openMenuId === e.id ? null : e.id);
                          }}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="#555">
                            <circle cx="12" cy="5" r="2" />
                            <circle cx="12" cy="12" r="2" />
                            <circle cx="12" cy="19" r="2" />
                          </svg>
                        </button>

                        {openMenuId === e.id && (
                          <div
                            className={`burger-menu ${menuPosition.openUp ? "up" : ""}`}
                            onClick={(ev) => ev.stopPropagation()}
                          >
                            <div className="burger-menu-item" onClick={() => { doAction("postpone", e.id); setOpenMenuId(null); }}>
                              Отложить
                            </div>
                            {e.phonenumber && (
                              <div className="burger-menu-item" onClick={() => { doAction("ndz", e.id); setOpenMenuId(null); }}>
                                НДЗ
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Контекстное меню — показывается только если contextMenu не null */}
      {contextMenu && (
        <div
          className="context-menu"
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          <div
            className="context-menu-item"
            onClick={() => {
              fetchTasks();       // запрашиваем данные заново
              setContextMenu(null); // закрываем меню
            }}
          >
            Обновить
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskTable;