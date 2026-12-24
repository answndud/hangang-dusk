# 자료 조사 (1~3단계)

사진은 눈으로 참고만 했고 저장소에 올리지 않았다.

## 환경
- WebGL2 그리기와 캡처: 된다. GPU가 없어 SwiftShader(소프트웨어)로 그리므로 프레임 속도는 측정할 수 없다.
- 접속됨: mediahub.seoul.go.kr, commons.wikimedia.org. 막힘: namu.wiki(403), overpass-api.de(연결 끊김).

## 본 자료
- https://mediahub.seoul.go.kr/archives/1503161 : 비 오는 저녁의 광장, 다리 옆모습, V자 부재, 교각 (2020)
- https://mediahub.seoul.go.kr/archives/2011031 : 매점 건물, 교각 주변, 포장 (2024)
- https://mediahub.seoul.go.kr/archives/2008735 : 뚝섬 야경 (2023)
- https://commons.wikimedia.org/wiki/Category:Cheongdam_Bridge : 2026년 4월의 다리 아랫면, 7호선 전동차, 야경
- https://structurae.net/structures/chungdam-grand-bridge : 주경간 90m, 강재 문형 다리 (검색 결과 요약으로만 확인)

## 다리에서 알아낸 것
- 벽식 교각의 둥근 양 끝마다 강재 V자 부재가 하나씩 서서 위층 주거더 두 줄을 받친다. 철도 거더는 두 V 사이로 지난다.
- 위층은 주거더 바깥으로 촘촘한 브래킷이 뻗고, 철도층은 상자형 거더 아래에 점검 통로가 달려 있다.
- 육지 쪽은 V가 아니라 둥근 기둥이 받친다.
- 조명: 교각 주황, 상판 아랫면과 V자 안쪽 초록. 교각 전체가 주황빛인 사진도 있어 시기마다 다르다.

## 치수
옆모습 사진에서 교각 간격 90m를 자로 삼아 구했다(`src/world/layout.ts`).
같은 자리와 화각(50mm, 다리에서 약 249m)으로 렌더링해 사진과 겹쳤을 때 교각, V자, 전동차, 상판 윗선이 거의 일치했다.
교각의 폭 방향 치수와 지면에서 수면까지의 높이는 눈대중 추정이다.
