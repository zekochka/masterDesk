# MasterDesk — STRIDE қауіп моделі

Мәртебе: жобаланған DFD. Сызба `masterdesk_threat_model.png`. OWASP Threat Dragon веб-құралында қайта салу/бекіту қадамы жоспарланған.

Компоненттер: қызметкер/браузер → Angular → ASP.NET Core API → PostgreSQL. Сенім шекаралары: B1 (интернет/қолданба), B2 (API/DB).

| STRIDE | Қауіп | Қорғаныс шарасы | Жауапты | Мәртебе |
| --- | --- | --- | --- | --- |
| S — Spoofing | JWT токенін қолдан жасау | HTTPS, signature/audience тексеруі, қысқа expiry | Ханкелді | Жоспарланды |
| T — Tampering | Баға/status API request ішінде өзгертілуі | Server-side validation, RBAC, рұқсат етілген status ауысуы | Ханкелді | Жоспарланды |
| R — Repudiation | Қызметкер әрекетін жоққа шығаруы | Audit: actorId, өзгеріске дейін/кейін, timestamp | Ханкелді | Жоспарланды |
| I — Information disclosure | Телефонның логтан шығуы | Логты маскалау, дерекке need-to-know қолжетімділік | Ханкелді | Жоспарланды |
| D — Denial of service | Кіру API-не көп сұрау | Rate limit, request limit, алерт | Ханкелді | Жоспарланды |
| E — Elevation of privilege | Шебер admin API шақыруы | Role-based authorization + HTTP 403 тест | Ханкелді | Жоспарланды |
