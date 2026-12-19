# 서명 키

앱을 업데이트할 때 같은 키로 서명해야 폰에 덮어 설치할 수 있어서, 안드로이드 기본 디버그 키 형식(별칭 androiddebugkey, 비밀번호 android)으로 하나 만들어 두었습니다.
GitHub Actions가 빌드할 때 이 파일을 ~/.android/debug.keystore로 복사합니다. 스토어에 올리는 정식 출시용 키가 아닙니다.
