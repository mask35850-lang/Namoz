package uz.namoz.vaqtlari;

/** core.js даги calc() нинг айнан нусхаси: Ўзбекистон мусулмонлари идораси жадвалига мосланган. */
final class PrayerCalc {
    static final String[] KEYS = {"fajr", "sun", "dhuhr", "asr", "magh", "isha"};
    private static final double D = Math.PI / 180, TZ = 5;
    private static final double FAJR = 15.5, ISHA = 15.5, SUN_ANG = 0.5, MAGH_ANG = 1.0;
    private static final double[] OFF = {-0.5, -2.5, -0.5, -0.5, 2.5, -0.5};

    private static double julian(int y, int m, int d) {
        if (m <= 2) { y--; m += 12; }
        double A = Math.floor(y / 100.0), B = 2 - A + Math.floor(A / 4);
        return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
    }
    /** {decl, eqt} */
    private static double[] sunPos(double jd) {
        double d = jd - 2451545.0, g = (357.529 + 0.98560028 * d) % 360, q = (280.459 + 0.98564736 * d) % 360;
        double L = (q + 1.915 * Math.sin(g * D) + 0.020 * Math.sin(2 * g * D)) % 360, e = 23.439 - 0.00000036 * d;
        double RA = Math.atan2(Math.cos(e * D) * Math.sin(L * D), Math.cos(L * D)) / D / 15;
        RA = ((RA % 24) + 24) % 24;
        return new double[]{Math.asin(Math.sin(e * D) * Math.sin(L * D)) / D, q / 15 - RA};
    }
    private static double fix(double h) { return ((h % 24) + 24) % 24; }

    /** Ярим тундан бошлаб дақиқаларда (Тошкент вақти): fajr, sun, dhuhr, asr, magh, isha */
    static int[] calc(int y, int m, int d, final double lat, double lng) {
        final double jd = julian(y, m, d) - lng / 360;
        double[] r = new double[6];
        r[0] = sat(jd, lat, FAJR, 5 / 24.0, -1);
        r[1] = sat(jd, lat, SUN_ANG, 6 / 24.0, -1);
        r[2] = mid(jd, 12 / 24.0);
        double dc = sunPos(jd + 13 / 24.0)[0];
        r[3] = sat(jd, lat, -Math.atan(1 / (2 + Math.tan(Math.abs(lat - dc) * D))) / D, 13 / 24.0, 1);
        r[4] = sat(jd, lat, MAGH_ANG, 18 / 24.0, 1);
        r[5] = sat(jd, lat, ISHA, 18 / 24.0, 1);
        double adj = TZ - lng / 15;
        int[] out = new int[6];
        for (int i = 0; i < 6; i++) out[i] = (int) Math.ceil((r[i] + adj) * 60 + OFF[i] - 1e-9);
        return out;
    }
    private static double mid(double jd, double t) { return fix(12 - sunPos(jd + t)[1]); }
    private static double sat(double jd, double lat, double ang, double t, int dir) {
        double dc = sunPos(jd + t)[0];
        double x = (-Math.sin(ang * D) - Math.sin(dc * D) * Math.sin(lat * D)) / (Math.cos(dc * D) * Math.cos(lat * D));
        double v = Math.acos(Math.max(-1, Math.min(1, x))) / D / 15;
        return mid(jd, t) + (dir < 0 ? -v : v);
    }
}
