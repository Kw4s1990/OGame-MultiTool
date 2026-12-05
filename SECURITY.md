# Bezpieczeństwo

Rdzeń zachowuje istniejący PBKDF2/AES-GCM i protokół synchronizacji; backend workera nie znajduje się w tej paczce. Nie zmieniono adresu workera. Hasło synchronizacji nie jest hasłem OGame.

Ryzyka wymagające audytu: stały token synchronizacji, lokalny fallback sekretów do localStorage, wpisywanie hasła w DOM, przekazywanie danych do MAIN przez MessageChannel, brak izolacji przed złośliwym kodem strony, migracja starych danych. Nowy bridge ogranicza hosty i metody oraz nie wysyła cookies, ale nie jest granicą bezpieczeństwa względem złośliwego kodu MAIN. Do czasu audytu unikaj synchronizacji w nowym rozszerzeniu.

Zgłaszaj podatności prywatnie autorowi, nie publikuj rzeczywistych sekretów. Przed publicznym wydaniem wykonaj skan sekretów i testy regresji.
