package tn.enicarthage.agregateur_evenements.dao;

import tn.enicarthage.agregateur_evenements.config.DatabaseConnection;
import tn.enicarthage.agregateur_evenements.exception.ConflictException;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Petit utilitaire JDBC : requetes parametrees uniquement (protection contre l'injection SQL),
 * gestion des transactions et traduction des erreurs de contrainte.
 */
public final class Sql {

    private Sql() {
    }

    @FunctionalInterface
    public interface Mapper<T> {
        T map(ResultSet rs) throws SQLException;
    }

    @FunctionalInterface
    public interface Travail<T> {
        T executer(Connection c) throws SQLException;
    }

    /** Execute sans transaction explicite (connexion rendue au pool ensuite). */
    public static <T> T avec(Travail<T> travail) {
        try (Connection c = DatabaseConnection.getConnection()) {
            return travail.executer(c);
        } catch (SQLException e) {
            throw traduire(e);
        }
    }

    /** Execute dans une transaction : commit si OK, rollback sur toute exception. */
    public static <T> T transaction(Travail<T> travail) {
        try (Connection c = DatabaseConnection.getConnection()) {
            c.setAutoCommit(false);
            try {
                T r = travail.executer(c);
                c.commit();
                return r;
            } catch (SQLException | RuntimeException e) {
                c.rollback();
                throw e;
            } finally {
                c.setAutoCommit(true);
            }
        } catch (SQLException e) {
            throw traduire(e);
        }
    }

    public static <T> List<T> liste(Connection c, String sql, Mapper<T> m, Object... params) {
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            lier(ps, params);
            try (ResultSet rs = ps.executeQuery()) {
                List<T> out = new ArrayList<>();
                while (rs.next()) {
                    out.add(m.map(rs));
                }
                return out;
            }
        } catch (SQLException e) {
            throw traduire(e);
        }
    }

    public static <T> T un(Connection c, String sql, Mapper<T> m, Object... params) {
        List<T> l = liste(c, sql, m, params);
        return l.isEmpty() ? null : l.get(0);
    }

    public static long nombre(Connection c, String sql, Object... params) {
        Long v = un(c, sql, rs -> rs.getLong(1), params);
        return v == null ? 0 : v;
    }

    public static double decimal(Connection c, String sql, Object... params) {
        Double v = un(c, sql, rs -> rs.getDouble(1), params);
        return v == null ? 0 : v;
    }

    public static int maj(Connection c, String sql, Object... params) {
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            lier(ps, params);
            return ps.executeUpdate();
        } catch (SQLException e) {
            throw traduire(e);
        }
    }

    /** INSERT : retourne l'identifiant genere. */
    public static int insert(Connection c, String sql, Object... params) {
        try (PreparedStatement ps = c.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            lier(ps, params);
            ps.executeUpdate();
            try (ResultSet k = ps.getGeneratedKeys()) {
                k.next();
                return k.getInt(1);
            }
        } catch (SQLException e) {
            throw traduire(e);
        }
    }

    private static void lier(PreparedStatement ps, Object[] params) throws SQLException {
        for (int i = 0; i < params.length; i++) {
            Object p = params[i];
            if (p instanceof LocalDateTime d) {
                ps.setTimestamp(i + 1, java.sql.Timestamp.valueOf(d));
            } else if (p instanceof Boolean b) {
                ps.setInt(i + 1, b ? 1 : 0);
            } else {
                ps.setObject(i + 1, p);
            }
        }
    }

    public static LocalDateTime date(ResultSet rs, String col) throws SQLException {
        java.sql.Timestamp t = rs.getTimestamp(col);
        return t == null ? null : t.toLocalDateTime();
    }

    /** Echappe % et _ pour un LIKE sur saisie utilisateur. */
    public static String like(String saisie) {
        return "%" + saisie.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
    }

    static RuntimeException traduire(SQLException e) {
        int code = e.getErrorCode();
        if (code == 1062) {
            return new ConflictException("Cette valeur existe deja.");
        }
        if (code == 1451) {
            return new ConflictException("Operation impossible : des elements dependants existent.");
        }
        if (code == 1452) {
            return new IllegalArgumentException("Reference invalide (element inexistant).");
        }
        System.err.println("[SQL] " + e.getMessage());
        return new IllegalStateException("Erreur base de donnees.", e);
    }
}
