"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { Input } from "@/components/ui/input"
import { createClient } from "@/lib/supabase/client"
import { useAuth } from "@/components/auth-provider"
import { formatDate } from "@/lib/utils"
import { toast } from "sonner"
import { MoreVertical, Shield, User, Search, Trash2 } from "lucide-react"
import type { Profile } from "@/lib/types"

export default function AdminUsersPage() {
    const { profile: currentProfile } = useAuth()
    const [users, setUsers] = useState<Profile[]>([])
    // Removed filteredUsers state, using useMemo instead
    const [searchQuery, setSearchQuery] = useState("")
    const [isLoading, setIsLoading] = useState(true)
    const supabase = createClient()

    const fetchUsers = useCallback(async () => {
        setIsLoading(true)
        const { data, error } = await supabase
            .from("profiles")
            .select("*")
            .order("created_at", { ascending: false })

        if (!error && data) {
            setUsers(data)
        }
        setIsLoading(false)
    }, [supabase])

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchUsers()
    }, [fetchUsers])

    const filteredUsers = useMemo(() => {
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase()
            return users.filter(
                (u) =>
                    u.full_name?.toLowerCase().includes(query) ||
                    u.email.toLowerCase().includes(query)
            )
        }
        return users
    }, [users, searchQuery])

    const updateRole = async (userId: string, newRole: "reader" | "admin" | "content_manager") => {
        // Prevent removing the last admin
        if (newRole !== "admin") {
            const adminCount = users.filter((u) => u.role === "admin").length
            const isCurrentUserAdmin = users.find((u) => u.id === userId)?.role === "admin"
            if (adminCount <= 1 && isCurrentUserAdmin) {
                toast.error("Cannot remove the last admin")
                return
            }
        }

        // Prevent self-demotion from admin
        if (userId === currentProfile?.id && currentProfile?.role === "admin" && newRole !== "admin") {
            toast.error("You cannot remove your own admin role")
            return
        }

        const { error } = await supabase
            .from("profiles")
            .update({ role: newRole })
            .eq("id", userId)

        if (error) {
            console.error("Role update error:", error)
            toast.error(`Failed to update user role: ${error.message}`)
        } else {
            toast.success(`User role updated to ${newRole}`)
            setUsers((prev) =>
                prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
            )
        }
    }

    const deleteUser = async (userId: string, fullName: string) => {
        if (userId === currentProfile?.id) {
            toast.error("You cannot delete your own profile")
            return
        }

        const userToDelete = users.find(u => u.id === userId)
        if (userToDelete?.role === "admin") {
            const adminCount = users.filter((u) => u.role === "admin").length
            if (adminCount <= 1) {
                toast.error("Cannot delete the last admin")
                return
            }
        }

        if (!confirm(`Are you sure you want to remove "${fullName}"? This will delete their profile data.`)) return

        const { error } = await supabase
            .from("profiles")
            .delete()
            .eq("id", userId)

        if (error) {
            console.error("User deletion error:", error)
            toast.error(`Failed to delete user: ${error.message}`)
        } else {
            toast.success("User profile removed")
            setUsers((prev) => prev.filter((u) => u.id !== userId))
        }
    }

    const stats = {
        total: users.length,
        admins: users.filter((u) => u.role === "admin").length,
        contentManagers: users.filter((u) => u.role === "content_manager").length,
        readers: users.filter((u) => u.role === "reader").length,
    }

    if (isLoading) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-8 w-48" />
                <div className="grid gap-4 sm:grid-cols-3">
                    {[1, 2, 3].map((i) => (
                        <Skeleton key={i} className="h-24" />
                    ))}
                </div>
                <Skeleton className="h-96" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold">Users</h1>
                <p className="text-muted-foreground">Manage user accounts and roles</p>
            </div>

            {/* Stats */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardContent className="p-6 flex items-center justify-between">
                        <div>
                            <p className="text-sm text-muted-foreground">Total Users</p>
                            <p className="text-2xl font-bold">{stats.total}</p>
                        </div>
                        <User className="h-8 w-8 text-muted-foreground" />
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6 flex items-center justify-between">
                        <div>
                            <p className="text-sm text-muted-foreground">Admins</p>
                            <p className="text-2xl font-bold">{stats.admins}</p>
                        </div>
                        <Shield className="h-8 w-8 text-primary" />
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6 flex items-center justify-between">
                        <div>
                            <p className="text-sm text-muted-foreground">Content Managers</p>
                            <p className="text-2xl font-bold">{stats.contentManagers}</p>
                        </div>
                        <User className="h-8 w-8 text-blue-500" />
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6 flex items-center justify-between">
                        <div>
                            <p className="text-sm text-muted-foreground">Readers</p>
                            <p className="text-2xl font-bold">{stats.readers}</p>
                        </div>
                        <User className="h-8 w-8 text-muted-foreground" />
                    </CardContent>
                </Card>
            </div>

            {/* Search */}
            <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search users..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                />
            </div>

            {/* Table */}
            <Card>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>User</TableHead>
                                <TableHead className="hidden md:table-cell">Email</TableHead>
                                <TableHead>Role</TableHead>
                                <TableHead className="hidden sm:table-cell">Joined</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredUsers.length > 0 ? (
                                filteredUsers.map((user) => (
                                    <TableRow key={user.id}>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <Avatar className="h-8 w-8">
                                                    <AvatarImage src={user.avatar_url || ""} />
                                                    <AvatarFallback>
                                                        {user.full_name?.charAt(0) || "U"}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <p className="font-medium">
                                                        {user.full_name || "No name"}
                                                        {user.id === currentProfile?.id && (
                                                            <span className="text-muted-foreground text-xs ml-2">
                                                                (you)
                                                            </span>
                                                        )}
                                                    </p>
                                                    <p className="text-sm text-muted-foreground md:hidden">
                                                        {user.email}
                                                    </p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell text-muted-foreground">
                                            {user.email}
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant={user.role === "admin" ? "default" : "secondary"}
                                                className={user.role === "content_manager" ? "bg-blue-500 text-white hover:bg-blue-600" : ""}
                                            >
                                                {user.role === "admin" && <Shield className="h-3 w-3 mr-1" />}
                                                {user.role === "content_manager" ? "Content Manager" : user.role}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="hidden sm:table-cell text-muted-foreground">
                                            {formatDate(user.created_at)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon">
                                                        <MoreVertical className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    {user.role !== "admin" && (
                                                        <DropdownMenuItem
                                                            onClick={() => updateRole(user.id, "admin")}
                                                        >
                                                            <Shield className="h-4 w-4 mr-2" />
                                                            Make Admin
                                                        </DropdownMenuItem>
                                                    )}
                                                    {user.role !== "content_manager" && (
                                                        <DropdownMenuItem
                                                            onClick={() => updateRole(user.id, "content_manager")}
                                                            disabled={user.id === currentProfile?.id && currentProfile?.role === "admin"}
                                                        >
                                                            <User className="h-4 w-4 mr-2" />
                                                            Make Content Manager
                                                        </DropdownMenuItem>
                                                    )}
                                                    {user.role !== "reader" && (
                                                        <DropdownMenuItem
                                                            onClick={() => updateRole(user.id, "reader")}
                                                            disabled={user.id === currentProfile?.id && currentProfile?.role === "admin"}
                                                        >
                                                            <User className="h-4 w-4 mr-2" />
                                                            Make Reader
                                                        </DropdownMenuItem>
                                                    )}
                                                    <DropdownMenuItem
                                                        className="text-destructive focus:text-destructive focus:bg-destructive/10"
                                                        onClick={() => deleteUser(user.id, user.full_name || "this user")}
                                                        disabled={user.id === currentProfile?.id}
                                                    >
                                                        <Trash2 className="h-4 w-4 mr-2" />
                                                        Remove User
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                                        {searchQuery ? "No users found" : "No users yet"}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
