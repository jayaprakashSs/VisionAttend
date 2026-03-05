const Loader = ({ text = "Loading..." }) => (
    <div className="loader">
        <div style={{ textAlign: "center" }}>
            <div className="spinner" />
            <div style={{ color: "var(--text-ghost)", fontSize: 13, marginTop: 12 }}>{text}</div>
        </div>
    </div>
);

export default Loader;
