import { useState, useEffect, useMemo, useCallback, memo } from "react";
import "./TaskTable.css";

const CONTEXT_MENU_WIDTH = 160;  // чуть больше min-width из CSS (140px) с запасом
const CONTEXT_MENU_ITEM_HEIGHT = 36; // примерная высота одного пункта с паддингами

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

const specialDescriptionTypes = [
  "продажа безлимита",
  "продление",
];

const hasSpecialDescription = (task) => {
  const type = (task.type || "").toLowerCase();
  return specialDescriptionTypes.some((t) => type.includes(t));
};

const formatPhoneNumber = (phone) => {
  if (!phone) return "";
  const cleaned = String(phone).replace(/\D/g, "");
  if (cleaned.length === 11) {
    const normalized = "8" + cleaned.substring(1);
    return normalized.replace(/^(\d)(\d{3})(\d{3})(\d{2})(\d{2})$/, "$1 $2 $3-$4-$5");
  }
  return cleaned;
};

const TaskRow = memo(function TaskRow({
  task,
  isIncoming,
  isCurrentIncoming,
  descriptionTitle,
  descriptionTime,
  descriptionDesc,
  isSelected,
  isActive,
  isMenuOpen,
  menuOpenUp,
  onSelectRow,
  onOpenTask,
  onAccept,
  onOpenClient,
  onCall,
  onPresent,
  onBurgerToggle,
  onPostpone,
  onNdz,
}) {
  return (
    <tr
      className={`
          ${isSelected ? "row-selected" : ""}
          ${isActive ? "row-active" : ""}
      `}
      onClick={() => onSelectRow(task.id)}
      onDoubleClick={() => onOpenTask(task.id)}
      onMouseDown={(ev) => { if (ev.detail >= 2) ev.preventDefault(); }}
    >
      <td className="col-check">
        {!isCurrentIncoming && (
          <input
            type="checkbox"
            onChange={(ev) => {
              const checkbox = ev.target;
              if (checkbox.checked) {
                onAccept(task.id)
                  .then(() => { checkbox.checked = false; })
                  .catch(() => { checkbox.checked = false; });
              }
            }}
          />
        )}
      </td>

      <td className="col-type">
        <span
          className="task-type"
          style={{
            "--type-color": task.color ? `#${task.color}` : "#999",
            "--type-bg": task.color ? `#${task.color}1A` : "#99999940"
          }}
        >
          {task.type}
        </span>
      </td>

      <td
        className="col-client"
        data-copy-type="client"
        data-id={task.id}
        onDoubleClick={(ev) => {
          ev.stopPropagation();
          onOpenClient(task.id);
        }}
      >
        <div className={`line-clamp-1 ${task.client ? "" : "text-empty"}`}>
          {task.client || "Не указано"}
        </div>
      </td>

      <td
        className="col-contact"
        data-copy-type="contact"
        data-id={task.id}
        title={`${formatPhoneNumber(task.phonenumber)} ${task.contact || ""}`.trim()}
      >
        {(task.contact || task.phonenumber) ? (
          <>
            <div className="line-clamp-1">
              {formatPhoneNumber(task.phonenumber)}
              {task.phonenumber && task.contact ? " " : ""}
              {task.contact}
            </div>
            {task.position && (
              <div className="client-contact line-clamp-1">{task.position}</div>
            )}
          </>
        ) : (
          <div className="line-clamp-1 text-empty">Не указано</div>
        )}
      </td>

      <td
        className="col-desc"
        data-copy-type="desc"
        data-id={task.id}
        title={descriptionTitle}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          {task.showPresent && (
            <button
              className="btn-present"
              title="Передать ответственному"
              onClick={() => onPresent(task.id)}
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

          {descriptionTime && (
            <span className="task-time">{descriptionTime}</span>
          )}

          {descriptionDesc && (
            <span className="desc-clamp">{descriptionDesc}</span>
          )}
        </div>
      </td>

      <td className="col-actions-cell">
        <div className="col-actions">
          {!isCurrentIncoming && task.phonenumber && (
            <button
              className="btn-call-green"
              title="Позвонить"
              onClick={() => onCall(task.id)}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 32 32">
                <circle cx="16" cy="16" r="15" fill="#4caf50" />
                <g transform="translate(4, 4)">
                  <path
                    fill="white"
                    d="M16.552 22.133c-1.44-.053-5.521-.617-9.795-4.89-4.273-4.274-4.836-8.354-4.89-9.795-.08-2.196 1.602-4.329 3.545-5.162a1.47 1.47 0 0 1 1.445.159c1.6 1.166 2.704 2.93 3.652 4.317a1.504 1.504 0 0 1-.256 1.986l-1.951 1.449a.48.48 0 0 0-.142.616c.442.803 1.228 1.999 2.128 2.899.901.9 2.153 1.738 3.012 2.23a.483.483 0 0 0 .644-.162l1.27-1.933a1.503 1.503 0 0 1 2.056-.332c1.407.974 3.049 2.059 4.251 3.598a1.47 1.47 0 0 1 .189 1.485c-.837 1.953-2.955 3.616-5.158 3.535"
                  />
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
                  const itemsCount = 1 + (task.phonenumber ? 1 : 0);
                  const menuHeight = itemsCount * CONTEXT_MENU_ITEM_HEIGHT;
                  const spaceBelow = window.innerHeight - rect.bottom;
                  onBurgerToggle(task.id, spaceBelow < menuHeight);
                }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="#555">
                  <circle cx="12" cy="5" r="2" />
                  <circle cx="12" cy="12" r="2" />
                  <circle cx="12" cy="19" r="2" />
                </svg>
              </button>

              {isMenuOpen && (
                <div
                  className={`burger-menu ${menuOpenUp ? "up" : ""}`}
                  onClick={(ev) => ev.stopPropagation()}
                >
                  <div className="burger-menu-item" onClick={() => onPostpone(task.id)}>
                    Отложить
                  </div>
                  {task.phonenumber && (
                    <div className="burger-menu-item" onClick={() => onNdz(task.id)}>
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
});

const TaskTable = () => {
  const [data, setData] = useState([]);
  const [contextMenu, setContextMenu] = useState(null);
  const [selectedRow, setSelectedRow] = useState(null);
  const [activeRow, setActiveRow] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [now, setNow] = useState(new Date());
  const [employeeOffsetMs, setEmployeeOffsetMs] = useState(0);
  const [copyData, setCopyData] = useState(null);

  const [menuPosition, setMenuPosition] = useState({
    openUp: false
  });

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

  const getTaskDate = (rawTime) => parse1CDate(rawTime);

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
    const update = () => setNow(getEmployeeNow());
    update();
    const timer = setInterval(update, 30000); // 30 сек
    return () => clearInterval(timer);
  }, [employeeOffsetMs]);

  // Загружаем задачи при первом открытии формы
  useEffect(() => {
    fetchTasks();
  }, []);

  // useEffect(() => {
  //   const handleContextMenu = (e) => {
  //     e.preventDefault();

  //     const cell = e.target.closest("[data-copy-type]");
  //     const willHaveCopyItem = Boolean(cell);

  //     if (cell) {
  //       setCopyData({ type: cell.dataset.copyType, id: Number(cell.dataset.id) });
  //     } else {
  //       setCopyData(null);
  //     }

  //     const itemsCount = 1 + (willHaveCopyItem ? 1 : 0);
  //     const menuHeight = itemsCount * CONTEXT_MENU_ITEM_HEIGHT;

  //     const x = Math.min(e.clientX, window.innerWidth - CONTEXT_MENU_WIDTH);
  //     const y = Math.min(e.clientY, window.innerHeight - menuHeight);

  //     setContextMenu({ x: Math.max(0, x), y: Math.max(0, y) });
  //   };

  //   document.addEventListener("contextmenu", handleContextMenu);

  //   return () =>
  //     document.removeEventListener("contextmenu", handleContextMenu);
  // }, []);

  useEffect(() => {
    let lastHandledAt = 0;

    const openMenu = (e) => {
      if (e.button !== 2) return;                 // только правая кнопка
      if (e.timeStamp - lastHandledAt < 250) return; // один физический клик мог прийти дважды
      lastHandledAt = e.timeStamp;

      e.preventDefault();

      const target = e.target instanceof Element ? e.target : null;
      const cell = target ? target.closest("[data-copy-type]") : null;

      if (cell) {
        setCopyData({ type: cell.dataset.copyType, id: Number(cell.dataset.id) });
      } else {
        setCopyData(null);
      }

      const itemsCount = 1 + (cell ? 1 : 0);
      const menuHeight = itemsCount * CONTEXT_MENU_ITEM_HEIGHT;
      const x = Math.min(e.clientX, window.innerWidth - CONTEXT_MENU_WIDTH);
      const y = Math.min(e.clientY, window.innerHeight - menuHeight);

      setContextMenu({ x: Math.max(0, x), y: Math.max(0, y) });
    };

    // если contextmenu всё-таки долетит (тонкий клиент) — гасим нативное меню,
    // своё уже открыто по pointerdown/mousedown
    const suppressNative = (e) => e.preventDefault();

    document.addEventListener("pointerdown", openMenu, true);
    document.addEventListener("mousedown", openMenu, true);
    document.addEventListener("contextmenu", suppressNative, true);

    return () => {
      document.removeEventListener("pointerdown", openMenu, true);
      document.removeEventListener("mousedown", openMenu, true);
      document.removeEventListener("contextmenu", suppressNative, true);
    };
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

  const doAction = useCallback((action, id) => {
    setActiveRow(id);
    return window.V8Proxy.fetch("TaskAction", { action, id })
      .catch((err) => {
        console.error(`TaskAction "${action}" failed for id=${id}:`, err);
        throw err;
      })
      .finally(() => {
        setActiveRow(null);
      });
  }, []);

  const handleSelectRow = useCallback((id) => {
    setSelectedRow(id);
  }, []);

  const handleOpenTask = useCallback((id) => {
    doAction("openTask", id)
      .then((res) => {
        const updated = res.json();
        if (updated) {
          setData((prev) =>
            prev.map((row) => (row.id === updated.id ? { ...row, ...updated } : row))
          );
        }
      })
      .catch(() => { });
  }, [doAction]);

  const handleAccept = useCallback((id) => {
    return doAction("openAccept", id);
  }, [doAction]);

  const handleOpenClient = useCallback((id) => {
    doAction("openClient", id)
      .then((res) => {
        const updated = res.json();
        if (updated && typeof updated === "object" && updated.id !== undefined) {
          setData((prev) =>
            prev.map((row) => (row.id === updated.id ? { ...row, ...updated } : row))
          );
        }
      })
      .catch(() => { });
  }, [doAction]);

  const handleCall = useCallback((id) => {
    doAction("call", id).catch(() => { });
  }, [doAction]);

  const handlePresent = useCallback((id) => {
    doAction("present", id).catch(() => { });
  }, [doAction]);

  const handlePostpone = useCallback((id) => {
    doAction("postpone", id).catch(() => { });
    setOpenMenuId(null);
  }, [doAction]);

  const handleNdz = useCallback((id) => {
    doAction("ndz", id).catch(() => { });
    setOpenMenuId(null);
  }, [doAction]);

  const handleBurgerToggle = useCallback((id, openUp) => {
    setMenuPosition({ openUp });
    setOpenMenuId((prev) => (prev === id ? null : id));
  }, []);

  const copySelectedText = async () => {
    if (!copyData) return;

    const row = data.find((t) => t.id === copyData.id);

    if (!row) return;

    let text = "";

    switch (copyData.type) {
      case "client":
        text = row.client || "";
        break;

      case "contact":
        text =
          `${formatPhoneNumber(row.phonenumber)}${row.phonenumber && row.contact ? " " : ""
          }${row.contact || ""}`;
        break;

      case "desc":
        text = row.desc || "";
        break;

      default:
        return;
    }

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }

    setContextMenu(null);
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

    const date = parse1CDate(rawTime);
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

  const getDescription = (task) => {
    const time = task.rawTime
      ? formatRelativeTime(task.rawTime, now, task.type)
      : "";

    if (hasSpecialDescription(task)) {
      return {
        title: `${task.desc}. ${time}`,
        time: null,
        desc: `${task.desc}. ${time}`,
      };
    }

    return {
      title: `${time ? time + " " : ""}${task.desc || ""}`,
      time,
      desc: task.desc || "",
    };
  };

  return (
    <div
      className="task-table-wrapper"
    >
      {/* <div className="task-table-title">Список моих задач</div> */}

      <table>
        <tbody>
          {sortedData.map((task) => {
            const isIncoming = (task.type || "").toLowerCase().includes("входящий");
            const isCurrentIncoming = isIncoming && task.id === -1;
            const description = getDescription(task);

            return (
              <TaskRow
                key={task.id}
                task={task}
                isIncoming={isIncoming}
                isCurrentIncoming={isCurrentIncoming}
                descriptionTitle={description.title}
                descriptionTime={description.time}
                descriptionDesc={description.desc}
                isSelected={selectedRow === task.id}
                isActive={activeRow === task.id}
                isMenuOpen={openMenuId === task.id}
                menuOpenUp={menuPosition.openUp}
                onSelectRow={handleSelectRow}
                onOpenTask={handleOpenTask}
                onAccept={handleAccept}
                onOpenClient={handleOpenClient}
                onCall={handleCall}
                onPresent={handlePresent}
                onBurgerToggle={handleBurgerToggle}
                onPostpone={handlePostpone}
                onNdz={handleNdz}
              />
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
          {copyData && (
            <div
              className="context-menu-item"
              onClick={copySelectedText}
            >
              Скопировать
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TaskTable;