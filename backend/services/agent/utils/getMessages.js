
import axios from "axios";

export const getMessages = async (conversationId, userId) => {
    try {
        if (!conversationId || !userId) {
            throw new Error("conversationId and userId are required");
        }

        const response = await axios.get(
            `${process.env.CHAT_SERVICE}/get-messages/${conversationId}`,
            {
                headers: {
                    "x-user-id": String(userId),
                },
                timeout: 10000,
            }
        );

        return response.data;
    } catch (error) {
        console.error(
            "Error fetching messages:",
            error.response?.data || error.message
        );
        throw error;
    }
};
