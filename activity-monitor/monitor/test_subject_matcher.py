
from monitor.subject_matcher import suggest_subject


subjects = [
    {
        "id": 9,
        "name": "Data Structures & Algorithms",
        "description": "Arrays, linked lists, stacks, queues, trees, graphs and dynamic programming.",
    },
    {
        "id": 10,
        "name": "Database Management Systems",
        "description": "SQL, normalization, transactions, indexing and database design.",
    },
    {
        "id": 11,
        "name": "Operating Systems",
        "description": "Processes, threads, scheduling, memory management and deadlocks.",
    },
    {
        "id": 12,
        "name": "Computer Networks",
        "description": "OSI model, TCP/IP, routing, switching and network protocols.",
    },
    {
        "id": 14,
        "name": "Deep Learning",
        "description": "Neural networks, CNN, RNN, backpropagation and optimization.",
    },
    {
        "id": 15,
        "name": "Java Programming",
        "description": "Core Java, OOP, collections, exception handling and multithreading.",
    },
    {
        "id": 13,
        "name": "Machine Learning",
        "description": "Supervised learning, unsupervised learning, regression and classification.",
    },
]


test_titles = [
    "Binary Tree Problems - LeetCode",
    "Database Normalization Notes",
    "Deadlock Detection in Operating Systems",
    "OSI Model Explained",
    "CNN Image Classification",
    "Java Collections Framework",
    "Supervised Learning - Regression",
    "Random unrelated window",
]

for title in test_titles:
    result = suggest_subject(title, subjects)

    if result:
        print(
            f"{title} -> {result['subject_name']} "
            f"(score: {result['confidence_score']})"
        )
    else:
        print(f"{title} -> No suggestion")

