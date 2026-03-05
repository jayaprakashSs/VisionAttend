const COLORS = ["#6EE7F7", "#A78BFA", "#34D399", "#FCD34D", "#F87171", "#60A5FA"];

const Avatar = ({ name = "U", size = 36, className = "" }) => {
    const color = COLORS[name.charCodeAt(0) % COLORS.length];
    const initials = name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();

    return (
        <div
            className={`avatar ${className}`}
            style={{
                width: size,
                height: size,
                background: color + "33",
                border: `2px solid ${color}66`,
                fontSize: size * 0.35,
                color: color,
            }}
        >
            {initials}
        </div>
    );
};

export default Avatar;
