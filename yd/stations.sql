-- 이어드림 노트 · 모든 수치는 실습용 가상 데이터입니다.
CREATE TABLE stations (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL
);
CREATE TABLE trips (
    station INTEGER REFERENCES stations(id),
    hour INTEGER,
    board INTEGER,
    alight INTEGER,
    PRIMARY KEY (station, hour)
);
INSERT INTO stations VALUES (1,'가역'),(2,'나역'),(3,'다역'),(4,'라역');
INSERT INTO trips VALUES
    (1,8,20,80), (1,18,70,30),
    (2,8,75,25), (2,18,15,85),
    (3,8,10,40), (3,18,0,0);

