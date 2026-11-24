
const SummaryCard = ({ title, value, description, color }) => {
    return (
        <div
            className="summary-card"
            style={{
                borderLeft: `5px solid ${color || "#173b65"}`
            }}
        >
            <div className="summary-card-content">

                <p className="summary-title">
                    {title}
                </p>

                <h2 className="summary-value">
                    {value ?? 0}
                </h2>

                {description && (
                    <p className="summary-description">
                        {description}
                    </p>
                )}

            </div>
        </div>
    );
};

export default SummaryCard;
